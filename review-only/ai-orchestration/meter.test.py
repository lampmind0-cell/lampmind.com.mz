import tempfile,sqlite3,threading,concurrent.futures
from pathlib import Path
from datetime import datetime,timezone
T=int(datetime(2026,12,24,22,tzinfo=timezone.utc).timestamp()*1000);DAY='2026-12-24'
sql=Path(__file__).with_name('meter.REVIEW_ONLY.sql').read_text()
tests=0
def check(v):
 global tests
 assert v;tests+=1
with tempfile.TemporaryDirectory() as d:
 p=str(Path(d)/'test.sqlite')
 def conn():
  c=sqlite3.connect(p,timeout=10,isolation_level=None);c.execute('PRAGMA foreign_keys=ON');return c
 c=conn();c.executescript(sql)
 c.execute('INSERT INTO ai_review_provider VALUES(?,?,?,?,?,?,?,?,?,?)',('cloudflare','CF',1,DAY,T,6650,6800,1000,4096000,512000))
 c.execute('INSERT INTO ai_review_provider VALUES(?,?,?,?,?,?,?,?,?,?)',('gemini','G',1,DAY,T,0,0,5,20480,2560))
 for provider,model in [('cloudflare','mistral'),('cloudflare','granite'),('gemini','gemini')]:c.execute('INSERT INTO ai_review_model VALUES(?,?)',(provider,model))
 for a,credits in [('a',20),('b',20),('c',0)]:
  c.execute('INSERT INTO ai_review_plan VALUES(?,?,?,?,?,?,?)',('t',a,1,credits,10,250,2))
  c.execute('INSERT INTO ai_review_entitlement VALUES(?,?,?)',('t',a,'document'))
  for i in range(5):c.execute('INSERT INTO ai_review_pipeline VALUES(?,?,?,?,?,?,?,?)',('t',a,f'p{i}','document',f'q{i}',T+1000,6,2))
 def reserve(c,a,p,role='draft',model='mistral',n=150,provider='cloudflare',scope='CF',t=T,units=3):
  try:
   c.execute('INSERT INTO ai_review_hold(tenant,actor,pipeline_id,role,provider,account_scope,model,service,utc_day,at_ms,held_units,held_neurons,held_requests,held_input,held_output,usd_micros) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',('t',a,p,role,provider,scope,model,'document',DAY,t,units,n,1,4096,384,0))
   return True
  except sqlite3.IntegrityError:return False
 # Account one call remaining; two concurrent transactions, exactly one admitted.
 bar=threading.Barrier(2)
 def attempt(i):
  db=conn();bar.wait();r=reserve(db,'a',f'p{i}');db.close();return r
 with concurrent.futures.ThreadPoolExecutor(2) as ex: res=list(ex.map(attempt,[0,1]))
 check(sum(res)==1)
 row=c.execute('SELECT pipeline_id FROM ai_review_hold').fetchone()[0]
 check(not reserve(c,'a',row))
 check(c.execute('SELECT count(*) FROM ai_review_hold').fetchone()[0]==1)
 check(not reserve(c,'b','p0'))
 # Settlement actual usage 0 releases reserved resources and quote units; another actor can reserve.
 c.execute("UPDATE ai_review_hold SET state='settled',used_units=0,used_neurons=0,used_requests=0,used_input=0,used_output=0 WHERE pipeline_id=?", (row,))
 check(reserve(c,'b','p0'))
 check(not reserve(c,'c','p0'))
 # malformed cross-account and expiration denied.
 check(not reserve(c,'a','p2',scope='CF-other'));check(not reserve(c,'a','p2',t=T+1000))
 # Reconcile uncertain and freeze, never remove or silently release.
 c.execute("UPDATE ai_review_hold SET state='uncertain' WHERE actor='b'")
 check(not reserve(c,'a','p3'))
 try:c.execute("DELETE FROM ai_review_hold WHERE actor='b'");check(False)
 except sqlite3.IntegrityError:check(True)
 try:c.execute("UPDATE ai_review_hold SET state='settled',used_units=0,used_neurons=0,used_requests=0,used_input=0,used_output=0 WHERE actor='b'");check(False)
 except sqlite3.IntegrityError:check(True)
 # Cross-provider sharing no paid, separate legitimate verified account only.
 check(reserve(c,'a','p4',n=0,provider='gemini',scope='G',model='gemini'))
 check(not reserve(c,'a','p4',role='review',n=0,provider='gemini',scope='G',model='gemini'))
 try:c.execute("UPDATE ai_review_hold SET state='settled' WHERE actor='a' AND pipeline_id='p4'");check(False)
 except sqlite3.IntegrityError:check(True)
 try:c.execute("UPDATE ai_review_pipeline SET max_units=999 WHERE actor='a' AND pipeline_id='p4'");check(False)
 except sqlite3.IntegrityError:check(True)
 check(not reserve(c,'a','p2',model='arbitrary-model'))
 print(f'{tests} SQLite atomic meter checks passed')
