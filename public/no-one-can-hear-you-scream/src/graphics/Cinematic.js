import*as f from"../../vendor/three.module.js";import{BackSide as Z,BoxGeometry as $,Mesh as v,MeshBasicMaterial as ee,MeshStandardMaterial as V,PointLight as te,Scene as se}from"../../vendor/three.module.js";var A=class extends se{constructor(){super();let e=new $;e.deleteAttribute("uv");let t=new V({side:Z}),i=new V,r=new te(16777215,900,28,2);r.position.set(.418,16.199,.3),this.add(r);let s=new v(e,t);s.position.set(-.757,13.219,.717),s.scale.set(31.713,28.305,28.591),this.add(s);let o=new v(e,i);o.position.set(-10.906,2.009,1.846),o.rotation.set(0,-.195,0),o.scale.set(2.328,7.905,4.651),this.add(o);let n=new v(e,i);n.position.set(-5.607,-.754,-.758),n.rotation.set(0,.994,0),n.scale.set(1.97,1.534,3.955),this.add(n);let a=new v(e,i);a.position.set(6.167,.857,7.803),a.rotation.set(0,.561,0),a.scale.set(3.927,6.285,3.687),this.add(a);let h=new v(e,i);h.position.set(-2.017,.018,6.124),h.rotation.set(0,.333,0),h.scale.set(2.002,4.566,2.064),this.add(h);let p=new v(e,i);p.position.set(2.291,-.756,-2.621),p.rotation.set(0,-.286,0),p.scale.set(1.546,1.552,1.496),this.add(p);let l=new v(e,i);l.position.set(-2.193,-.369,-5.547),l.rotation.set(0,.516,0),l.scale.set(3.875,3.487,2.986),this.add(l);let c=new v(e,C(50));c.position.set(-16.116,14.37,8.208),c.scale.set(.1,2.428,2.739),this.add(c);let u=new v(e,C(50));u.position.set(-16.109,18.021,-8.207),u.scale.set(.1,2.425,2.751),this.add(u);let g=new v(e,C(17));g.position.set(14.904,12.198,-1.832),g.scale.set(.15,4.265,6.331),this.add(g);let m=new v(e,C(43));m.position.set(-.462,8.89,14.52),m.scale.set(4.38,5.441,.088),this.add(m);let M=new v(e,C(20));M.position.set(3.235,11.486,-12.541),M.scale.set(2.5,2,.1),this.add(M);let T=new v(e,C(100));T.position.set(0,20,0),T.scale.set(1,.1,1),this.add(T)}dispose(){let e=new Set;this.traverse(t=>{t.isMesh&&(e.add(t.geometry),e.add(t.material))});for(let t of e)t.dispose()}};function C(d){let e=new ee;return e.color.setScalar(d),e}import{Clock as he,HalfFloatType as ue,NoBlending as ce,Vector2 as W,WebGLRenderTarget as fe}from"../../vendor/three.module.js";var E={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};import{ShaderMaterial as H,UniformsUtils as le}from"../../vendor/three.module.js";import{BufferGeometry as ie,Float32BufferAttribute as G,OrthographicCamera as re,Mesh as oe}from"../../vendor/three.module.js";var x=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}},ae=new re(-1,1,1,-1,0,1),z=class extends ie{constructor(){super(),this.setAttribute("position",new G([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new G([0,2,0,0,2,0],2))}},ne=new z,b=class{constructor(e){this._mesh=new oe(ne,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,ae)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}};var w=class extends x{constructor(e,t){super(),this.textureID=t!==void 0?t:"tDiffuse",e instanceof H?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=le.clone(e.uniforms),this.material=new H({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this.fsQuad=new b(this.material)}render(e,t,i){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=i.texture),this.fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}};var y=class extends x{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,i){let r=e.getContext(),s=e.state;s.buffers.color.setMask(!1),s.buffers.depth.setMask(!1),s.buffers.color.setLocked(!0),s.buffers.depth.setLocked(!0);let o,n;this.inverse?(o=0,n=1):(o=1,n=0),s.buffers.stencil.setTest(!0),s.buffers.stencil.setOp(r.REPLACE,r.REPLACE,r.REPLACE),s.buffers.stencil.setFunc(r.ALWAYS,o,4294967295),s.buffers.stencil.setClear(n),s.buffers.stencil.setLocked(!0),e.setRenderTarget(i),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),s.buffers.color.setLocked(!1),s.buffers.depth.setLocked(!1),s.buffers.color.setMask(!0),s.buffers.depth.setMask(!0),s.buffers.stencil.setLocked(!1),s.buffers.stencil.setFunc(r.EQUAL,1,4294967295),s.buffers.stencil.setOp(r.KEEP,r.KEEP,r.KEEP),s.buffers.stencil.setLocked(!0)}},B=class extends x{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}};var U=class{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){let i=e.getSize(new W);this._width=i.width,this._height=i.height,t=new fe(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:ue}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new w(E),this.copyPass.material.blending=ce,this.clock=new he}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());let t=this.renderer.getRenderTarget(),i=!1;for(let r=0,s=this.passes.length;r<s;r++){let o=this.passes[r];if(o.enabled!==!1){if(o.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(r),o.render(this.renderer,this.writeBuffer,this.readBuffer,e,i),o.needsSwap){if(i){let n=this.renderer.getContext(),a=this.renderer.state.buffers.stencil;a.setFunc(n.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),a.setFunc(n.EQUAL,1,4294967295)}this.swapBuffers()}y!==void 0&&(o instanceof y?i=!0:o instanceof B&&(i=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new W);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let i=this._width*this._pixelRatio,r=this._height*this._pixelRatio;this.renderTarget1.setSize(i,r),this.renderTarget2.setSize(i,r);for(let s=0;s<this.passes.length;s++)this.passes[s].setSize(i,r)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}};import{Color as pe}from"../../vendor/three.module.js";var D=class extends x{constructor(e,t,i=null,r=null,s=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=i,this.clearColor=r,this.clearAlpha=s,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this._oldClearColor=new pe}render(e,t,i){let r=e.autoClear;e.autoClear=!1;let s,o;this.overrideMaterial!==null&&(o=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(s=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:i),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(s),this.overrideMaterial!==null&&(this.scene.overrideMaterial=o),e.autoClear=r}};import{AdditiveBlending as me,Color as X,HalfFloatType as L,MeshBasicMaterial as ge,ShaderMaterial as F,UniformsUtils as K,Vector2 as S,Vector3 as P,WebGLRenderTarget as O}from"../../vendor/three.module.js";import{Color as de}from"../../vendor/three.module.js";var j={name:"LuminosityHighPassShader",shaderID:"luminosityHighPass",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new de(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};var R=class d extends x{constructor(e,t,i,r){super(),this.strength=t!==void 0?t:1,this.radius=i,this.threshold=r,this.resolution=e!==void 0?new S(e.x,e.y):new S(256,256),this.clearColor=new X(0,0,0),this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let s=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);this.renderTargetBright=new O(s,o,{type:L}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let l=0;l<this.nMips;l++){let c=new O(s,o,{type:L});c.texture.name="UnrealBloomPass.h"+l,c.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(c);let u=new O(s,o,{type:L});u.texture.name="UnrealBloomPass.v"+l,u.texture.generateMipmaps=!1,this.renderTargetsVertical.push(u),s=Math.round(s/2),o=Math.round(o/2)}let n=j;this.highPassUniforms=K.clone(n.uniforms),this.highPassUniforms.luminosityThreshold.value=r,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new F({uniforms:this.highPassUniforms,vertexShader:n.vertexShader,fragmentShader:n.fragmentShader}),this.separableBlurMaterials=[];let a=[3,5,7,9,11];s=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);for(let l=0;l<this.nMips;l++)this.separableBlurMaterials.push(this.getSeperableBlurMaterial(a[l])),this.separableBlurMaterials[l].uniforms.invSize.value=new S(1/s,1/o),s=Math.round(s/2),o=Math.round(o/2);this.compositeMaterial=this.getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;let h=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=h,this.bloomTintColors=[new P(1,1,1),new P(1,1,1),new P(1,1,1),new P(1,1,1),new P(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors;let p=E;this.copyUniforms=K.clone(p.uniforms),this.blendMaterial=new F({uniforms:this.copyUniforms,vertexShader:p.vertexShader,fragmentShader:p.fragmentShader,blending:me,depthTest:!1,depthWrite:!1,transparent:!0}),this.enabled=!0,this.needsSwap=!1,this._oldClearColor=new X,this.oldClearAlpha=1,this.basic=new ge,this.fsQuad=new b(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this.basic.dispose(),this.fsQuad.dispose()}setSize(e,t){let i=Math.round(e/2),r=Math.round(t/2);this.renderTargetBright.setSize(i,r);for(let s=0;s<this.nMips;s++)this.renderTargetsHorizontal[s].setSize(i,r),this.renderTargetsVertical[s].setSize(i,r),this.separableBlurMaterials[s].uniforms.invSize.value=new S(1/i,1/r),i=Math.round(i/2),r=Math.round(r/2)}render(e,t,i,r,s){e.getClearColor(this._oldClearColor),this.oldClearAlpha=e.getClearAlpha();let o=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),s&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this.fsQuad.material=this.basic,this.basic.map=i.texture,e.setRenderTarget(null),e.clear(),this.fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=i.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this.fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this.fsQuad.render(e);let n=this.renderTargetBright;for(let a=0;a<this.nMips;a++)this.fsQuad.material=this.separableBlurMaterials[a],this.separableBlurMaterials[a].uniforms.colorTexture.value=n.texture,this.separableBlurMaterials[a].uniforms.direction.value=d.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[a]),e.clear(),this.fsQuad.render(e),this.separableBlurMaterials[a].uniforms.colorTexture.value=this.renderTargetsHorizontal[a].texture,this.separableBlurMaterials[a].uniforms.direction.value=d.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[a]),e.clear(),this.fsQuad.render(e),n=this.renderTargetsVertical[a];this.fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this.fsQuad.render(e),this.fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,s&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(i),this.fsQuad.render(e)),e.setClearColor(this._oldClearColor,this.oldClearAlpha),e.autoClear=o}getSeperableBlurMaterial(e){let t=[];for(let i=0;i<e;i++)t.push(.39894*Math.exp(-.5*i*i/(e*e))/e);return new F({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new S(.5,.5)},direction:{value:new S(.5,.5)},gaussianCoefficients:{value:t}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float gaussianCoefficients[KERNEL_RADIUS];

				void main() {
					float weightSum = gaussianCoefficients[0];
					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianCoefficients[i];
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`})}getCompositeMaterial(e){return new F({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`})}};R.BlurDirectionX=new S(1,0);R.BlurDirectionY=new S(0,1);import{ColorManagement as ve,RawShaderMaterial as xe,UniformsUtils as Te,LinearToneMapping as Me,ReinhardToneMapping as be,CineonToneMapping as Se,AgXToneMapping as _e,ACESFilmicToneMapping as Ce,NeutralToneMapping as we,SRGBTransfer as Re}from"../../vendor/three.module.js";var Y={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`
	
		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};var N=class extends x{constructor(){super();let e=Y;this.uniforms=Te.clone(e.uniforms),this.material=new xe({name:e.name,uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader}),this.fsQuad=new b(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,i){this.uniforms.tDiffuse.value=i.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},ve.getTransfer(this._outputColorSpace)===Re&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Me?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===be?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Se?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Ce?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===_e?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===we&&(this.material.defines.NEUTRAL_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}};var I=class{constructor(e="default",t=null){if(t&&(typeof t.trackResource!="function"||typeof t.releaseResource!="function"))throw new TypeError("Owner must implement trackResource and releaseResource");this.scopeId=e,this.owner=t,this._resources=new Set,this._disposers=new Map,this._mixers=new Set,this._disposed=!1}get resources(){return this._resources}get mixers(){return this._mixers}get disposed(){return this._disposed}get trackedResourceCount(){return this._resources.size}hasResource(e){return this._resources.has(e)}track(e,t){if(!e)return e;if(this._disposed)throw new Error("ResourceScope is disposed: "+this.scopeId);if(this._resources.has(e))return e;let i=typeof t=="function"?t:typeof e.dispose=="function"?()=>e.dispose():null;if(!i)throw new TypeError("Tracked resource requires a disposer");if(this.owner){if(this.owner.hasResource?.(e))throw new Error("Resource already belongs to another scope");this.owner.trackResource(e,i),this._disposers.set(e,()=>this.owner.releaseResource(e))}else this._disposers.set(e,i);return this._resources.add(e),e}trackMany(e=[]){for(let t of e)this.track(t);return e}trackResource(e,t){return this.track(e,t)}releaseResource(e){if(!this._resources.has(e))return!1;let t=this._disposers.get(e);return this._resources.delete(e),this._disposers.delete(e),this._mixers.delete(e),t(),!0}trackMixer(e){return!e||this._mixers.has(e)||(this.track(e,()=>{e.stopAllAction?.();let t=e.getRoot?.();t&&e.uncacheRoot?.(t)}),this._mixers.add(e)),e}updateMixers(e){if(this._disposed)return;let t=Number.isFinite(e)?Math.max(0,Math.min(.1,e)):0;for(let i of this._mixers)i.update(t)}disposeTrackedResources(){let e=[];for(let t of Array.from(this._resources).reverse())try{this.releaseResource(t)}catch(i){e.push(i)}if(e.length)throw new AggregateError(e,"Resource cleanup failed in "+this.scopeId)}dispose(){this._disposed||(this._disposed=!0,this.disposeTrackedResources())}};var k=class{constructor(e,t,i={}){if(!e?.renderer||!e.scene||!e.camera||!t?.track)throw Error("Engine and ResourceScope required");this.engine=e,this.scope=new I("cinematic",t),this.options={enableBloom:!0,bloomStrength:.22,bloomRadius:.55,bloomThreshold:.88,grainAmount:.04,envIntensity:.75,...i},this.elapsed=0}init(){if(this.composer||this.scope.disposed)return this;let{renderer:e,scene:t,camera:i}=this.engine,r=this.options,s=a=>this.scope.track(a),o=t.environment,n=t.environmentIntensity;try{let a=s(new f.PMREMGenerator(e)),h=new A;try{this.envRenderTarget=s(a.fromScene(h,.04))}finally{h.dispose()}t.environment=this.envRenderTarget.texture,t.environmentIntensity=r.envIntensity,this.scope.track({},()=>{t.environment===this.envRenderTarget.texture&&(t.environment=o,t.environmentIntensity=n)});let p=this.composer=s(new U(e)),l=c=>(p.addPass(s(c)),c);return l(new D(t,i)),r.enableBloom&&(this.bloomPass=l(new R(e.getSize(new f.Vector2),r.bloomStrength,r.bloomRadius,r.bloomThreshold))),this.grainPass=l(new w({uniforms:{tDiffuse:{value:null},uAmount:{value:r.grainAmount},uTime:{value:0}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"uniform sampler2D tDiffuse;uniform float uAmount,uTime;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);float n=fract(sin(dot(gl_FragCoord.xy+fract(uTime*17.3),vec2(127.1,311.7)))*43758.5453)-.5;gl_FragColor=vec4(max(c.rgb+n*uAmount,vec3(0.)),c.a);}"})),l(new N),this}catch(a){throw this.dispose(),a}}createProceduralPBRMaterial(e="plaster",t={}){let[i,r,s]={plaster:[[168,152,134],.88,.02],limestone:[[110,116,126],.92,.05],walnut:[[74,47,31],.62,.08],brushedMetal:[[92,102,116],.34,.85]}[e]||[[168,152,134],.88,.02],o=f.MathUtils.clamp(Math.floor(t.size||1024),16,2048),n=t.scope||this.scope,a=[0,1,2].map(h=>{let p=document.createElement("canvas");p.width=p.height=o;let l=p.getContext("2d"),c=l.createImageData(o,o),u=123;for(let m=0;m<o*o;m++){u=Math.imul(u,1664525)+1013904223>>>0;let M=u/4294967296-.5+(s>.5||e==="walnut"?.22*Math.sin(m/o*.35):0);for(let T=0;T<3;T++)c.data[4*m+T]=h===0?i[T]+55*M:h===1?128+150*M:235-34*Math.abs(M);c.data[4*m+3]=255}l.putImageData(c,0,0);let g=n.track(new f.CanvasTexture(p));return h||(g.colorSpace=f.SRGBColorSpace),g.wrapS=g.wrapT=f.RepeatWrapping,g.repeat.set(t.repeatX??2,t.repeatY??2),g.anisotropy=Math.min(8,this.engine.renderer.capabilities.getMaxAnisotropy()),g});return n.track(new f.MeshStandardMaterial({map:a[0],bumpMap:a[1],roughnessMap:a[2],bumpScale:t.bumpScale??.03,roughness:t.roughness??r,metalness:t.metalness??s}))}render(e=1/60,t=this.elapsed+e){this.scope.disposed||!this.composer||(this.elapsed=t,this.grainPass.uniforms.uTime.value=t,this.composer.render(e))}resize(e,t){!this.scope.disposed&&this.composer&&(this.composer.setPixelRatio(this.engine.renderer.getPixelRatio()),this.composer.setSize(Math.max(1,e),Math.max(1,t)))}async captureStill(e=2560,t=1440,i="image/png",r=.95){if(!this.composer||this.scope.disposed||![e,t].every(u=>Number.isInteger(u)&&u>0&&u<=4096)||e*t>8294400)throw Error("Invalid capture dimensions or inactive pipeline");let{renderer:s,camera:o}=this.engine,n=s.getSize(new f.Vector2),a=o.aspect,h=this.composer,p=s.getRenderTarget(),l=h.renderToScreen,c=document.createElement("canvas");c.width=e,c.height=t;try{o.aspect=e/t,o.updateProjectionMatrix(),h.renderToScreen=!1,h.setPixelRatio(1),h.setSize(e,t);let u=h.passes.at(-1),g=u.render,m=new f.WebGLRenderTarget(e,t,{colorSpace:f.SRGBColorSpace});try{u.render=function(_,ye,q,...J){return g.call(this,_,m,q,...J)},h.render(0);let M=new Uint8Array(e*t*4);s.readRenderTargetPixels(m,0,0,e,t,M);let T=c.getContext("2d"),Q=T.createImageData(e,t);for(let _=0;_<t;_++)Q.data.set(M.subarray(_*e*4,(_+1)*e*4),(t-1-_)*e*4);T.putImageData(Q,0,0)}finally{u.render=g,m.dispose()}}finally{h.renderToScreen=l,s.setRenderTarget(p),o.aspect=a,o.updateProjectionMatrix(),this.resize(n.x,n.y)}return new Promise((u,g)=>c.toBlob(m=>m?u(m):g(Error("Capture failed")),i,r))}dispose(){this.scope.dispose(),this.composer=null}},pt=k;export{k as AxiomHighFidelityPipeline,pt as default};
