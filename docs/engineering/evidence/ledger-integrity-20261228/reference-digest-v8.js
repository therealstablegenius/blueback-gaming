// Only used in this verification isolate: independent SHA-256 reference for ASCII fixtures.
// Not a product crypto implementation; browser/Node native WebCrypto remains the deployed code's dependency.
const primes=[];for(let n=2;primes.length<64;n++){if(!primes.some(p=>p*p<=n&&n%p===0))primes.push(n)}
const K=primes.map(p=>Math.floor((Math.cbrt(p)%1)*4294967296)>>>0);
const H=primes.slice(0,8).map(p=>Math.floor((Math.sqrt(p)%1)*4294967296)>>>0);
const rotr=(x,n)=>(x>>>n)|(x<<(32-n));
function digestBytes(input){
 const n=input.length,len=Math.ceil((n+9)/64)*64,buf=new Uint8Array(len);buf.set(input);buf[n]=128;
 const view=new DataView(buf.buffer);view.setUint32(len-4,n*8);const h=H.slice(),w=new Uint32Array(64);
 for(let i=0;i<len;i+=64){
  for(let j=0;j<16;j++)w[j]=view.getUint32(i+4*j);
  for(let j=16;j<64;j++){const a=w[j-15],b=w[j-2];w[j]=(w[j-16]+(rotr(a,7)^rotr(a,18)^(a>>>3))+w[j-7]+(rotr(b,17)^rotr(b,19)^(b>>>10)))>>>0;}
  let [a,b,c,d,e,f,g,z]=h;
  for(let j=0;j<64;j++){const t1=(z+(rotr(e,6)^rotr(e,11)^rotr(e,25))+((e&f)^((~e)&g))+K[j]+w[j])>>>0;const t2=((rotr(a,2)^rotr(a,13)^rotr(a,22))+((a&b)^(a&c)^(b&c)))>>>0;z=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}
  [a,b,c,d,e,f,g,z].forEach((x,j)=>h[j]=(h[j]+x)>>>0);
 }
 const out=new ArrayBuffer(32),dv=new DataView(out);h.forEach((x,i)=>dv.setUint32(i*4,x));return out;
}
class ASCIIEncoder{encode(s){if(/[^\x00-\x7f]/.test(s))throw Error('Only ASCII fixture data permitted');return Uint8Array.from(s,c=>c.charCodeAt(0))}}
const shaSubtle={async digest(name,bytes){if(name!=='SHA-256')throw Error('Unexpected digest');return digestBytes(bytes)}};
const fixtureGlobal={crypto:{subtle:shaSubtle}};
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const vectors=[['','e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],['abc','ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],['abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq','248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1']];
for(const [input,expected] of vectors)if(hex(digestBytes(new ASCIIEncoder().encode(input)))!==expected)throw Error('Reference SHA vector failure');
