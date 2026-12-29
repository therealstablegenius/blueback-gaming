(() => {
    const target=new URL("./index.wasm",location.href);
    const packed=new URL("./index.wasm.gz",location.href);
    const original=globalThis.fetch.bind(globalThis);
    globalThis.fetch=async (input,init)=>{
      const url=new URL(input instanceof Request?input.url:String(input),location.href);
      if(url.origin!==target.origin||url.pathname!==target.pathname)return original(input,init);
      if(typeof DecompressionStream!=="function")throw Error("This browser does not support the compressed Hooligan KC WebAssembly preview.");
      const response=await original(packed.href,init);
      if(!response.ok||!response.body)throw Error("Hooligan KC WebAssembly download failed: "+response.status);
      return new Response(response.body.pipeThrough(new DecompressionStream("gzip")),{status:200,headers:{"Content-Type":"application/wasm","Content-Length":"35376909"}});
    };
  })();