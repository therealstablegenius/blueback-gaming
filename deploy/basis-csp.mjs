// three 0.170's basis_transcoder.js (Emscripten/embind) builds two helpers with `new Function`,
// which needs CSP 'unsafe-eval'. Rather than weaken the policy, the build swaps in closure
// equivalents (what Emscripten emits with DYNAMIC_EXECUTION=0). Throws if upstream changes shape.
function craftInvokerFunction(humanName,argTypes,classType,invoker,fn){
  var argCount=argTypes.length;
  if(argCount<2)throwBindingError("argTypes array size mismatch! Must at least get return value and 'this' types!");
  var isMethod=argTypes[1]!==null&&classType!==null,stack=usesDestructorStack(argTypes),returns=argTypes[0].name!=="void",expected=argCount-2;
  return createNamedFunction(humanName,function(...args){
    if(args.length!==expected)throwBindingError('function '+humanName+' called with '+args.length+' arguments, expected '+expected);
    var destructors=stack?[]:null,wired=[fn];
    if(isMethod)wired.push(argTypes[1]['toWireType'](destructors,this));
    for(var i=0;i<expected;++i)wired.push(argTypes[i+2]['toWireType'](destructors,args[i]));
    var rv=invoker(...wired);
    if(stack)runDestructors(destructors);
    else for(var j=isMethod?1:2;j<argCount;++j){var d=argTypes[j].destructorFunction;if(d!==null)d(wired[j===1?1:j-2+(isMethod?2:1)]);}
    if(returns)return argTypes[0]['fromWireType'](rv);
  });
}
const methodCaller=`var __emval_get_method_caller=(argCount,argTypes,kind)=>{var types=emval_lookupTypes(argCount,argTypes);var retType=types.shift();argCount--;var name="methodCaller<("+types.map(t=>t.name).join(", ")+") => "+retType.name+">";return emval_addMethodCaller(createNamedFunction(name,(obj,func,destructorsRef,args)=>{var offset=0,values=kind===0?[obj]:[];for(var i=0;i<argCount;++i){values.push(types[i].readValueFromPointer(args+offset));offset+=types[i]["argPackAdvance"]}var rv=kind===1?Reflect.construct(func,values):func.call(...values);if(!retType.isVoid)return emval_returnValue(retType,destructorsRef,rv)}))}`;

export function removeDynamicCode(source){
  const swap=(start,next,replacement)=>{
    const a=source.indexOf(start),b=source.indexOf(next,a);
    if(a<0||b<0)throw Error('basis_transcoder.js changed: cannot find '+start);
    source=source.slice(0,a)+replacement+source.slice(b);
  };
  swap('function craftInvokerFunction(','var __embind_register_class_constructor=',craftInvokerFunction.toString());
  swap('var __emval_get_method_caller=',';var __emval_get_module_property=',methodCaller);
  return source;
}
