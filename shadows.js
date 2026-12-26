// Three maps of what stands in the sun: around the skier, around the scene, and the forest to some hundred metres.
import {T,U,R,shade,cam} from './core.js';
import {small,lite} from './data.js';
const S=lite?512:small?1024:2048,rts=[],cams=[],bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);export const LAYERS=[1,2,3];let f=0;
export function build(size=S){for(let i=0;i<3;i++){const d=new T.DepthTexture(size,size,T.FloatType);d.compareFunction=T.LessEqualCompare;d.minFilter=d.magFilter=T.LinearFilter;const r=new T.WebGLRenderTarget(size,size,{depthBuffer:true,depthTexture:d,format:T.RedFormat,type:T.UnsignedByteType});rts.push(r);const c=new T.OrthographicCamera(-1,1,1,-1,0,1);c.layers.set(LAYERS[i]);cams.push(c);U['sh'+i].value=d}}
const r=new T.Vector3(),u=new T.Vector3(),b=new T.Vector3(),p=new T.Vector3();
export function draw(focus){f++;const s=U.sunDir.value,F=U.camFwd.value;
  for(let i=0;i<3;i++){if(i===2&&f%3!==1&&f>6||small&&i===1&&f%2&&f>6)continue;const h=U.shR.value[i],c=cams[i];p.copy(focus);p.x+=F.x*h*[.12,.62,.75][i];p.z+=F.z*h*[.12,.62,.75][i];p.y+=F.y*h*[.1,.4,.45][i];
    b.copy(s);r.set(0,1,0).cross(b).normalize();u.crossVectors(b,r);const q=2*h/rts[i].width;const x=Math.round(p.dot(r)/q)*q,y=Math.round(p.dot(u)/q)*q,z=p.dot(b);p.set(0,0,0).addScaledVector(r,x).addScaledVector(u,y).addScaledVector(b,z);
    const far=[60,320,1500][i];c.left=c.bottom=-h;c.right=c.top=h;c.near=0;c.far=2*far;c.position.copy(p).addScaledVector(b,far);c.up.copy(u);c.lookAt(p);c.updateMatrixWorld();c.updateProjectionMatrix();
    U.shM.value[i].multiplyMatrices(bias,c.projectionMatrix).multiply(c.matrixWorldInverse);R.setRenderTarget(rts[i]);R.clear(false,true,false);R.render(shade,c)}}
