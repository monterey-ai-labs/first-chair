// The renderer, the uniforms everybody shares, and small helpers.
import * as T from './lib/three.module.min.js';
import {HEAD,FULL} from './glsl.js';
export {T};
export const U={tH:{value:null},tO:{value:null},tD:{value:null},tS:{value:null},tG:{value:null},tOG:{value:null},tPic:{value:null},outerAt:{value:new T.Vector2()},
  sunDir:{value:new T.Vector3(0,1,0)},sunCol:{value:new T.Vector3(1,1,1)},camPos:{value:new T.Vector3()},camFwd:{value:new T.Vector3()},camGround:{value:0},sh:{value:Array.from({length:9},()=>new T.Vector3())},
  tSky:{value:null},tAir:{value:null},tSun:{value:null},sh0:{value:null},sh1:{value:null},sh2:{value:null},shM:{value:[new T.Matrix4(),new T.Matrix4(),new T.Matrix4()]},shR:{value:[15,75,380]},haze:{value:4e-6},
  tN:{value:null},wb:{value:new T.Vector3(1,1,1)},tT0:{value:null},tT1:{value:null},trackAt:{value:new T.Vector2()},time:{value:0},lodCam:{value:new T.Vector3()},wind:{value:.5}};
export let R=null;
export function boot(canvas){R=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false,depth:false});R.autoClear=false;R.info.autoReset=false;R.outputColorSpace=T.LinearSRGBColorSpace;R.toneMapping=T.NoToneMapping;R.getContext().getExtension('EXT_color_buffer_float');R.getContext().getExtension('OES_texture_float_linear');return R}
export const mat=(vs,fs,u={},o={})=>new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:HEAD+vs,fragmentShader:HEAD+fs,uniforms:{...U,...u},...o});
export const tex=(data,w,h,format,type,o={})=>{const t=new T.DataTexture(data,w,h,format,type);t.minFilter=t.magFilter=T.NearestFilter;t.colorSpace=T.NoColorSpace;t.unpackAlignment=1;Object.assign(t,o);t.needsUpdate=true;return t};
export const target=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false,...o});
const tri=new T.BufferGeometry();tri.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
const fsScene=new T.Scene(),fsMesh=new T.Mesh(tri),fsCam=new T.Camera();fsMesh.frustumCulled=false;fsScene.add(fsMesh);
export const pass=(fs,u={},o={})=>mat(FULL,fs,u,{depthTest:false,depthWrite:false,...o});
export function blit(m,rt){fsMesh.material=m;R.setRenderTarget(rt||null);R.render(fsScene,fsCam)}
export const scene=new T.Scene(),shade=new T.Scene();scene.matrixWorldAutoUpdate=true;
export const cam=new T.PerspectiveCamera(62,1,.12,90000);
