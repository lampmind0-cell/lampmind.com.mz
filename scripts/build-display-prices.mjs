// Input: response bytes from verified fixed source, on stdin; only derived public prices on stdout.
import {derivePrices} from './derive-display-prices.mjs';
let data='';for await(const chunk of process.stdin){data+=chunk;if(data.length>65536)throw Error('source too large')}
const result=derivePrices(JSON.parse(data));process.stdout.write(JSON.stringify(result)+'\n')
