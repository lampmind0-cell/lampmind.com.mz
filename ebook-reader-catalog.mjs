/* Fixed manifest of the five founder-published free PDFs; no arbitrary sources. */
export const books=Object.freeze([
  {
    "id": "free-1",
    "name": "Programação Ladder — Do Zero à Automação Industrial",
    "url": "https://fggxyjgwuybzagzzniwx.supabase.co/storage/v1/object/public/materiais/1785586833391-LampMind_Programacao_Ladder-1.pdf",
    "cover": "./assets/ebooks/free-1.webp"
  },
  {
    "id": "free-2",
    "name": "Comandos Eléctricos — Fundamentos de Acionamento de Motores",
    "url": "https://fggxyjgwuybzagzzniwx.supabase.co/storage/v1/object/public/materiais/1785586885137-LampMind_Comandos_Eletricos-3.pdf",
    "cover": "./assets/ebooks/free-2.webp"
  },
  {
    "id": "free-3",
    "name": "Vida Universitária — Guia Completo para Aproveitar Cada Fase",
    "url": "https://fggxyjgwuybzagzzniwx.supabase.co/storage/v1/object/public/materiais/1785586930094-LampMind_Vida_Universitaria.pdf",
    "cover": "./assets/ebooks/free-3.webp"
  },
  {
    "id": "free-4",
    "name": "Empreendedorismo para Jovens Moçambicanos",
    "url": "https://fggxyjgwuybzagzzniwx.supabase.co/storage/v1/object/public/materiais/1785613664591-LampMind_Empreendedorismo_Jovens_Mocambicanos.pdf",
    "cover": "./assets/ebooks/free-4.webp"
  },
  {
    "id": "free-5",
    "name": "Pequenos Experimentos — Ciência para Fazer em Casa",
    "url": "https://fggxyjgwuybzagzzniwx.supabase.co/storage/v1/object/public/materiais/1785683536677-LampMind_Pequenos_Experimentos.pdf",
    "cover": "./assets/ebooks/free-5.webp"
  }
].map(Object.freeze));
export const getBook=id=>books.find(book=>book.id===id)||null;
export const returnHash=(id,from)=>from==='academia'?'#academia':from==='biblioteca'?'#biblioteca':from==='guardados'?'#guardados':from==='produto'&&getBook(id)?'#produto-'+id:'#loja';
