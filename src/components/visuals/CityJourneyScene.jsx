'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Three cities as white architectural models on one waterfront. The trip starts
// in morning light over Singapore and lands at dusk in the UAE, when `uDusk`
// turns the windows on.
const CITY_DISTANCE = 74;
const DUBAI_DISTANCE = 100;
const { smoothstep, damp, lerp } = THREE.MathUtils;
const DAY = { sky: '#8fb9e0', horizon: '#dde9f3', sun: '#fff4e2', water: '#c9dae4' };
const DUSK = { sky: '#1b2750', horizon: '#d6937a', sun: '#ffb083', water: '#2a3560', fill: '#6f7fc0' };
const SG_TOWERS = [-4, -.5, 3].map(x => ({ x, z: -1, height: 9, width: 2.15, depth: 2.1, lean: -.12 }));
const AD_TOWERS = [[-4.5,8.5,-1],[-2.1,11.5,-2],[.6,10,0],[3.2,8.3,-1],[5.6,6.7,.5]].map(([x,height,z], i) => ({ x, z, height, width: 1.7, depth: 1.5, lean: (i - 2) * -.28, round: true }));

function randomSequence(seed) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

function skyline(seed) {
  const random = randomSequence(seed);
  return Array.from({ length: 44 }, (_, i) => ({ x: (i - 21.5) * 1.1 + random() * .5, z: -6 - random() * 9, height: 1.2 + Math.pow(random(), 1.6) * 5.6, width: .7 + random() * .9, depth: .8 + random(), lean: 0 }));
}
const SG_BUILDINGS = skyline(45), AD_BUILDINGS = skyline(91);

// One palette of matte model materials, shared by every city.
const light = { uDusk: { value: 0 } };
function clay(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: .82, metalness: 0, ...options });
}
function facade(color) {
  const material = clay(color);
  material.onBeforeCompile = shader => {
    shader.uniforms.uDusk = light.uDusk;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFacade; varying vec3 vPlace; varying float vUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = (modelMatrix * vec4(position, 1.)).xyz; vUp = abs(normal.y); vFacade = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uDusk; varying vec2 vFacade; varying vec3 vPlace; varying float vUp;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float window(out float lit) {
          vec2 grid = vec2(vFacade.x * 16., vPlace.y * 4.2);
          vec2 cell = fract(grid), edge = fwidth(grid);
          lit = step(.52, hash(floor(grid) + floor(vPlace.x * .7)));
          vec2 inside = smoothstep(vec2(.2, .26) - edge, vec2(.2, .26) + edge, cell) * (1. - smoothstep(vec2(.8, .74) - edge, vec2(.8, .74) + edge, cell));
          // Fade the grid before it can shimmer in the distance.
          return inside.x * inside.y * (1. - smoothstep(.3, .75, max(edge.x, edge.y))) * step(vUp, .5);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float lit; float pane = window(lit);
        diffuseColor.rgb *= 1. - pane * mix(.17, .4, uDusk);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1., .66, .34) * pane * lit * uDusk * 1.5;`);
  };
  return material;
}
const WHITE = facade('#f3f3f1'), PALE = facade('#e4e8ea'), PLAIN = clay('#f4f4f2'), STONE = clay('#dfe2e2');
const LEAF = clay('#a3b59c'), LEAF_DARK = clay('#7f9681', { side: THREE.DoubleSide }), TRUNK = clay('#c9beb1'), ROSE = clay('#dcb7bd', { side: THREE.DoubleSide });
const POOL = clay('#7fb4c9', { roughness: .15 }), GOLD = clay('#d8b778', { roughness: .5 });
const PANE = clay('#46536b', { roughness: .3 });
const GLASS = clay('#dbe8ec', { roughness: .15, transparent: true, opacity: .55, side: THREE.DoubleSide });

function towerGeometry(building) {
  const { width, height, depth, lean, round } = building;
  const geometry = round ? new THREE.CylinderGeometry(width * .43, width * .57, height, 48, 32) : new THREE.BoxGeometry(width, height, depth, 1, 32, 1);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) + height / 2) / height;
    p.setX(i, p.getX(i) * (1 - t * .06 + (round ? Math.sin(t*Math.PI)*.12 : 0)) + lean * t * t);
    if (round) { p.setY(i, p.getY(i) + p.getZ(i) * 1.15 * Math.pow(t,8)); p.setZ(i,p.getZ(i)*.78); }
    else p.setZ(i, p.getZ(i) + Math.sign(p.getZ(i)) * Math.pow(1-t,3) * .7);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function Building({ building, material }) {
  const geometry = useMemo(() => towerGeometry(building), [building]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={material} position={[building.x, building.height / 2, building.z]} castShadow receiveShadow />;
}

function combine(parts) {
  const geometry = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return geometry;
}

// Rails, ribs and branches as thin tubes, so they catch light like the rest of the model.
function Curves({ paths, material, radius = .025 }) {
  const geometry = useMemo(() => combine(paths.map(path => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p))), Math.min(40, path.length), radius, 4, false))), [paths, radius]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={material} castShadow />;
}

function Palm({ position, scale = 1 }) {
  const leaves = useMemo(() => {
    const p = [];
    for(let a=0;a<9;a++) for(let i=0;i<8;i++) {
      const angle=a/9*Math.PI*2, t=i/8, n=(i+1)/8;
      const point=(r,w)=>[Math.cos(angle)*r*1.3-Math.sin(angle)*w,2.15+Math.sin(r*Math.PI)*.6-r*.45,Math.sin(angle)*r*1.3+Math.cos(angle)*w];
      p.push(...point(t,-.1*(1-t)),...point(t,.1*(1-t)),...point(n,0));
    }
    const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geometry.computeVertexNormals(); return geometry;
  }, []);
  useEffect(() => () => leaves.dispose(), [leaves]);
  return <group position={position} scale={scale}>
    <mesh position={[0,1.05,0]} material={TRUNK} castShadow><cylinderGeometry args={[.06,.1,2.1,6]} /></mesh>
    <mesh geometry={leaves} material={LEAF_DARK} castShadow />
  </group>;
}

function SuperTree({ position, scale = 1 }) {
  const planting=useMemo(()=>combine(Array.from({length:96},(_,i)=>{
    const a=i*2.4,y=.2+(i%24)*.13;
    return new THREE.IcosahedronGeometry(.12,1).scale(.8,1.7,.7).translate(Math.cos(a)*.28,y,Math.sin(a)*.28);
  })),[]);
  useEffect(()=>()=>planting.dispose(),[planting]);
  const { branches, rings } = useMemo(() => {
    const branches=[], rings=[];
    for(let a=0;a<24;a++) {
      const angle=a/24*Math.PI*2, path=[];
      for(let i=0;i<=14;i++) {
        const t=i/14, r=.24+Math.pow(t,4)*2.05;
        path.push([Math.cos(angle+t*.18)*r,t*4.8,Math.sin(angle+t*.18)*r]);
      }
      branches.push(path);
    }
    for(const [r,y] of [[.35,1.5],[.5,2.8],[.85,3.5],[1.4,4.05],[1.85,4.5],[2.3,4.8],[1.85,4.92]]) {
      rings.push(Array.from({length:37},(_,i)=>[Math.cos(i/36*Math.PI*2)*r,y,Math.sin(i/36*Math.PI*2)*r]));
    }
    return {branches,rings};
  }, []);
  return <group position={position} scale={scale}>
    <mesh position={[0,1.7,0]} material={LEAF}><cylinderGeometry args={[.26,.4,3.4,16]} /></mesh>
    <mesh geometry={planting} material={LEAF} castShadow />
    <Curves paths={branches} material={ROSE} /><Curves paths={rings} material={ROSE} />
    <mesh position={[0,4.8,0]} material={ROSE} castShadow><cylinderGeometry args={[1.85,2.3,.07,48]} /></mesh>
  </group>;
}

function Conservatory({ position, scale }) {
  const ribs=useMemo(()=>Array.from({length:19},(_,j)=>{
    const z=(j/18-.5)*2, r=Math.sqrt(1-z*z);
    return Array.from({length:49},(_,i)=>[Math.cos(i/48*Math.PI)*r,Math.sin(i/48*Math.PI)*r,z]);
  }),[]);
  return <group position={position} scale={scale}>
    <mesh material={GLASS}><sphereGeometry args={[1,40,20,0,Math.PI*2,0,Math.PI/2]} /></mesh>
    <Curves paths={ribs} material={PLAIN} radius={.012} />
    <mesh position={[0,.04,0]} rotation={[-Math.PI/2,0,0]} material={LEAF}><circleGeometry args={[.98,40]} /></mesh>
  </group>;
}

function Gardens() {
  const skyway=useMemo(()=>{
    const path=new THREE.CatmullRomCurve3([[7,3.65,1],[8.4,3.45,2.4],[10.5,3.25,1.5],[11.3,3.25,-1.4]].map(p=>new THREE.Vector3(...p)));
    return {geometry:new THREE.TubeGeometry(path,48,.07,5,false),rails:[0,.18].map(h=>path.getPoints(64).map(p=>[p.x,p.y+h,p.z]))};
  },[]);
  const beds=useMemo(()=>combine([[7,0,1,2.6],[11.3,0,-1.4,2.2],[14.5,0,1,1.8],[8.8,0,-4,1.7]].map(([x,y,z,s])=>new THREE.SphereGeometry(1,16,8).scale(s,.22,s).translate(x,y,z))),[]);
  useEffect(()=>()=>{skyway.geometry.dispose();beds.dispose();},[skyway,beds]);
  return <group name="Gardens by the Bay">
    <mesh geometry={beds} material={LEAF} receiveShadow />
    <SuperTree position={[7,0,1]} /><SuperTree position={[11.3,0,-1.4]} scale={.85} /><SuperTree position={[14.5,0,1]} scale={.65} /><SuperTree position={[8.8,0,-4]} scale={.65} />
    <mesh geometry={skyway.geometry} material={GOLD} castShadow />
    <Curves paths={skyway.rails} material={GOLD} />
    <Conservatory position={[15,0,-6]} scale={[3.1,2.5,2]} /><Conservatory position={[9.5,0,-8]} scale={[3.7,1.7,2.2]} />
  </group>;
}

function GrandMosque() {
  const geometry=useMemo(()=>{
    const parts=[new THREE.BoxGeometry(7,.9,3.5).translate(0,.45,0)];
    for(const x of [-3,-2.4,-1.8,-1.2,-.6,0,.6,1.2,1.8,2.4,3]) parts.push(new THREE.CylinderGeometry(.055,.075,1.2,8).translate(x,.6,1.85));
    for(const x of [-3.4,3.4]) for(const z of [-1.5,1.5]) {
      parts.push(new THREE.CylinderGeometry(.1,.17,3.4,12).translate(x,1.7,z),new THREE.ConeGeometry(.14,.6,12).translate(x,3.7,z),new THREE.CylinderGeometry(.24,.24,.08,16).translate(x,2.8,z));
    }
    for(const [x,z,r] of [[0,0,1.1],[-1.9,0,.65],[1.9,0,.65],[-2.8,1,.32],[2.8,1,.32]]) {
      parts.push(new THREE.SphereGeometry(r,24,16,0,Math.PI*2,0,Math.PI/2).scale(1,1.2,1).translate(x,.9,z),new THREE.ConeGeometry(.055,.35,8).translate(x,.9+r*1.2+.12,z));
    }
    return combine(parts);
  },[]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <group name="Sheikh Zayed Grand Mosque" position={[-10,0,1]}>
    <mesh geometry={geometry} material={PLAIN} castShadow receiveShadow />
    <mesh position={[0,.025,2.5]}><boxGeometry args={[7,.04,.8]} /><primitive object={POOL} attach="material" /></mesh>
  </group>;
}

function Dubai() {
  const khalifa=useMemo(()=>{
    const parts=[];
    for(let tier=0;tier<12;tier++) {
      const y=tier*1.12, r=1.05*(1-tier/14);
      parts.push(new THREE.CylinderGeometry(r*.8,r,1.14,18).translate(0,y+.57,0));
      for(let wing=0;wing<3;wing++) {
        const angle=wing/3*Math.PI*2;
        if(tier+wing<12) parts.push(new THREE.CylinderGeometry(r*.47,r*.55,1.12,12).translate(Math.cos(angle)*r*.8,y+.56,Math.sin(angle)*r*.8));
      }
    }
    parts.push(new THREE.CylinderGeometry(.025,.16,2.5,12).translate(0,14.6,0),new THREE.ConeGeometry(.035,1.5,8).translate(0,16.6,0));
    return combine(parts);
  },[]);
  const sail=useMemo(()=>{
    const shape=new THREE.Shape();shape.moveTo(-1.2,0);shape.lineTo(-1.2,6.5);shape.bezierCurveTo(2.2,4.8,2.6,1.4,1.4,0);shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:.7,bevelEnabled:true,bevelThickness:.06,bevelSize:.08,bevelSegments:2,steps:1});
    const outline=shape.getPoints(48).map(p=>[p.x,p.y,.82]);
    const floors=Array.from({length:22},(_,i)=>{const y=.25+i*.25;return [[-1.05,y,.84],[1.7*(1-Math.pow(y/6.7,2)),y,.84]];});
    return {geometry,lines:[outline,...floors]};
  },[]);
  useEffect(()=>()=>{khalifa.dispose();sail.geometry.dispose();},[khalifa,sail]);
  return <group name="Dubai skyline">
    <mesh name="Burj Khalifa" geometry={khalifa} position={[0,0,-2]} material={WHITE} castShadow />
    <group name="Burj Al Arab" position={[7,0,1]} rotation={[0,-.15,0]}>
      <mesh geometry={sail.geometry} material={PLAIN} castShadow />
      <Curves paths={sail.lines} material={STONE} />
      <mesh position={[-1.25,3.4,.4]} material={PLAIN}><cylinderGeometry args={[.08,.13,7,12]} /></mesh>
      <mesh position={[-1.5,5.3,1]} material={STONE} castShadow><cylinderGeometry args={[.55,.55,.1,32]} /></mesh>
    </group>
    <group name="Dubai Frame" position={[-6,0,-1]}>
      {[-1.15,1.15].map(x=><mesh key={x} position={[x,1.85,0]} material={GOLD} castShadow><boxGeometry args={[.25,3.7,.3]} /></mesh>)}
      <mesh position={[0,3.65,0]} material={GOLD} castShadow><boxGeometry args={[2.55,.28,.3]} /></mesh>
    </group>
  </group>;
}

function City({ kind, groupRef }) {
  const singapore = kind === 'singapore';
  const dubai = kind === 'dubai';
  const boat = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-6.6,-1); shape.quadraticCurveTo(-1,-1.8,7.4,-.75); shape.quadraticCurveTo(8.2,.1,6.7,1); shape.quadraticCurveTo(-1,1.55,-6.1,.95); shape.quadraticCurveTo(-7,.5,-6.6,-1);
    const railPoints=shape.getPoints(100), lift=x=>Math.pow(Math.max(0,x-4)/4,2)*.4;
    const geometry=new THREE.ExtrudeGeometry(shape, { depth: .26, bevelEnabled: true, bevelThickness: .08, bevelSize: .12, bevelSegments: 4, steps: 1 });
    const vertices=geometry.attributes.position;
    for(let i=0;i<vertices.count;i++) vertices.setZ(i,vertices.getZ(i)+lift(vertices.getX(i)));
    geometry.computeVertexNormals();
    return {geometry,rails:[...([.13,.32].map(h=>railPoints.map(p=>[p.x,9.38+h+lift(p.x),-p.y-1]))),...railPoints.filter((_,i)=>i%4===0).map(p=>[[p.x,9.44+lift(p.x),-p.y-1],[p.x,9.7+lift(p.x),-p.y-1]])]};
  }, []);
  useEffect(() => () => boat.geometry.dispose(), [boat]);
  const towers = singapore ? SG_TOWERS : AD_TOWERS;
  const buildings = singapore ? SG_BUILDINGS : AD_BUILDINGS;
  return <group ref={groupRef} name={kind} position={[singapore ? 0 : dubai ? DUBAI_DISTANCE : CITY_DISTANCE,0,0]}>
    <mesh position={[0,-.12,-6]} material={STONE} receiveShadow><boxGeometry args={[56,.3,18]} /></mesh>
    <mesh position={[0,.04,2.6]} material={PLAIN} receiveShadow><boxGeometry args={[56,.08,.5]} /></mesh>
    {buildings.map((building, i) => <Building key={'background'+i} building={building} material={PALE} />)}
    {!dubai && towers.map((building, i) => <Building key={i} building={building} material={WHITE} />)}
    {singapore ? <>
      <mesh name="Marina Bay Sands SkyPark" geometry={boat.geometry} material={PLAIN} position={[0,9.08,-1]} rotation={[-Math.PI/2,0,0]} castShadow />
      <mesh position={[-.3,9.44,-1]} material={STONE}><boxGeometry args={[11.5,.045,1.8]} /></mesh>
      <mesh name="Infinity pool" position={[-.7,9.47,-.35]} material={POOL}><boxGeometry args={[9.6,.02,.65]} /></mesh>
      <Curves paths={boat.rails} material={STONE} radius={.012} />
      {[-4.8,-3.5,-2.2,-.9,.4,1.7,3,4.3,5.6].map(x => <Palm key={x} position={[x,9.48,-1.85]} scale={.23} />)}
      <Gardens />
    </> : dubai ? <Dubai /> : <GrandMosque />}
    {[-20,-17,-14,8,12,16,20].map(x => <Palm key={x} position={[x,0,2.3]} scale={singapore ? .6 : .85} />)}
  </group>;
}

function Waterfront({ compact, sky }) {
  const water=useMemo(()=>{
    const reflector=new Reflector(new THREE.PlaneGeometry(420,260),{textureWidth:compact?384:1024,textureHeight:compact?384:1024,multisample:compact?0:4,clipBias:.003,shader:{
      uniforms:{tDiffuse:{value:null},color:{value:null},textureMatrix:{value:null},uTime:{value:0},uWater:{value:new THREE.Color()},uHorizon:{value:new THREE.Color()}},
      vertexShader:`uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWorld;
        void main(){vUv=textureMatrix*vec4(position,1.0);vWorld=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader:`uniform sampler2D tDiffuse; uniform float uTime; uniform vec3 uWater, uHorizon; varying vec4 vUv; varying vec3 vWorld;
        void main(){
          vec2 uv=vUv.xy/vUv.w;
          float wave=sin(vWorld.z*3.2+uTime*.7+sin(vWorld.x*1.1))*sin(vWorld.z*1.7-uTime*.35+vWorld.x*.3);
          uv.x+=wave*.0013;
          vec3 mirror=vec3(0.);
          for(int i=-3;i<=3;i++) mirror+=texture2D(tDiffuse,uv+vec2(0.,float(i)*.0028)).rgb;
          mirror/=7.;
          vec3 view=normalize(cameraPosition-vWorld);
          float fresnel=pow(1.-abs(view.y),2.);
          vec3 color=mix(uWater,mirror,.3+fresnel*.5)*(1.+wave*.018);
          float distance=length(cameraPosition.xz-vWorld.xz);
          color=mix(color,uHorizon,smoothstep(55.,135.,distance));
          gl_FragColor=vec4(color,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }});
    reflector.rotation.x=-Math.PI/2;reflector.position.set(50,-.3,10);
    return reflector;
  },[compact]);
  useEffect(()=>()=>{water.geometry.dispose();water.dispose();},[water]);
  useFrame((_,delta)=>{
    const {uTime,uWater,uHorizon}=water.material.uniforms;
    uTime.value+=Math.min(delta,.05);uWater.value.copy(sky.water);uHorizon.value.copy(sky.horizon);
  });
  return <primitive object={water} />;
}

function Sky({ sky }) {
  const material=useMemo(()=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uTop:{value:sky.top},uHorizon:{value:sky.horizon}},
    vertexShader:'varying vec3 vDirection; void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 uTop,uHorizon; varying vec3 vDirection;
      void main(){float h=normalize(vDirection).y;gl_FragColor=vec4(mix(uHorizon,uTop,pow(clamp(h*3.4,0.,1.),.8)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}),[sky]);
  const mesh=useRef();
  useFrame(({camera})=>mesh.current.position.copy(camera.position));
  return <mesh ref={mesh} material={material} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[180,32,24]} /></mesh>;
}

const ROUTE = new THREE.CatmullRomCurve3([[6,10.5,6],[20,15,9],[38,17,10],[56,16,9],[74,15,4]].map(p=>new THREE.Vector3(...p)));

function planeGeometry() {
  const wing=(points,thickness)=>{
    const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
    return new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2}).rotateX(Math.PI/2);
  };
  // Nose towards +x.
  const parts=[
    new THREE.CapsuleGeometry(.13,1.75,8,20).rotateZ(Math.PI/2),
    new THREE.ConeGeometry(.128,.55,20).rotateZ(Math.PI/2).translate(-1.12,.02,0),
    wing([[.28,0],[-.05,0],[-.62,1.45],[-.46,1.45]],.012),
    wing([[.28,0],[-.05,0],[-.62,-1.45],[-.46,-1.45]],.012),
    wing([[-.95,0],[-1.2,0],[-1.42,.52],[-1.3,.52]],.008).translate(0,.06,0),
    wing([[-.95,0],[-1.2,0],[-1.42,-.52],[-1.3,-.52]],.008).translate(0,.06,0),
    wing([[-.9,0],[-1.25,0],[-1.46,.56],[-1.3,.56]],.03).rotateX(-Math.PI/2).translate(0,.06,.015),
    ...[-.55,.55].map(z=>new THREE.CapsuleGeometry(.065,.22,6,12).rotateZ(Math.PI/2).translate(.02,-.11,z)),
  ];
  return combine(parts.map(part=>part.index?part.toNonIndexed():part));
}

function Flight({ position }) {
  const plane=useRef(), trail=useRef();
  const {body,line}=useMemo(()=>({body:planeGeometry(),line:new THREE.TubeGeometry(ROUTE,240,.022,5,false)}),[]);
  const ahead=useMemo(()=>new THREE.Vector3(),[]);
  useEffect(()=>()=>{body.dispose();line.dispose();},[body,line]);
  useFrame(({clock})=>{
    const t=flightProgress(position.current);
    const flying=t>.002&&t<.998;
    plane.current.visible=trail.current.visible=flying;
    if(!flying) return;
    ROUTE.getPointAt(t,plane.current.position);
    ROUTE.getTangentAt(t,ahead);
    plane.current.rotation.set(Math.sin(clock.elapsedTime*.7)*.05-.12,-Math.atan2(ahead.z,ahead.x),Math.asin(ahead.y),'YZX');
    // The tail end fades by simply being left behind.
    const total=line.index.count, end=Math.floor(t*240)*30;
    const begin=Math.max(0,end-90*30);
    line.setDrawRange(begin,Math.min(total,end)-begin);
  });
  return <>
    <group ref={plane} scale={1.35}>
      <mesh geometry={body} material={PLAIN} />
      {Array.from({length:22},(_,i)=><mesh key={i} position={[.78-i*.07,.035,0]} material={PANE}><boxGeometry args={[.028,.036,.252]} /></mesh>)}
      <mesh position={[.955,.05,0]} material={PANE}><boxGeometry args={[.05,.035,.16]} /></mesh>
    </group>
    <mesh ref={trail} geometry={line}><meshBasicMaterial color="#ffffff" transparent opacity={.6} fog={false} /></mesh>
  </>;
}
const flightProgress = p => smoothstep(p,.2,.64)*.6+THREE.MathUtils.clamp((p-.2)/.44,0,1)*.4;

function World({ progress, compact }) {
  const cities=[useRef(),useRef(),useRef()];
  const sun=useRef(), fill=useRef();
  const position=useRef(progress.current);
  const { camera, scene } = useThree();
  const sky=useMemo(()=>({top:new THREE.Color(DAY.sky),horizon:new THREE.Color(DAY.horizon),water:new THREE.Color(DAY.water),from:Object.fromEntries(Object.entries(DAY).map(([k,v])=>[k,new THREE.Color(v)])),to:Object.fromEntries(Object.entries(DUSK).map(([k,v])=>[k,new THREE.Color(v)]))}),[]);
  const rig=useMemo(()=>({eye:new THREE.Vector3(),look:new THREE.Vector3(),plane:new THREE.Vector3(),a:new THREE.Vector3(),b:new THREE.Vector3()}),[]);

  useFrame((_,delta)=>{
    const dt=Math.min(delta,.05);
    position.current=damp(position.current,progress.current,5,dt);
    const p=position.current, dusk=smoothstep(p,.42,.72);
    light.uDusk.value=dusk;
    sky.top.lerpColors(sky.from.sky,sky.to.sky,dusk);
    sky.horizon.lerpColors(sky.from.horizon,sky.to.horizon,dusk);
    sky.water.lerpColors(sky.from.water,sky.to.water,dusk);
    scene.fog.color.copy(sky.horizon);

    // Arriving cities rise out of the ground like a model being set down.
    const rise=[1,smoothstep(p,.46,.68),smoothstep(p,.76,.9)];
    cities.forEach((city,i)=>{city.current.scale.y=Math.max(.001,rise[i]);city.current.visible=rise[i]>.002;});
    cities[0].current.visible=p<.62;

    const { eye, look, plane, a, b }=rig;
    ROUTE.getPointAt(flightProgress(p),plane);
    // Singapore, then alongside the plane, then the UAE waterfront.
    const t0=smoothstep(p,0,.24);
    eye.set(lerp(13,8,t0),lerp(7,11,t0),lerp(33,30,t0));look.set(lerp(-5.5,-3,t0),lerp(5.4,7,t0),0);
    const chase=smoothstep(p,.18,.34);
    eye.lerp(a.set(plane.x+4,plane.y+2.7,plane.z+11),chase);look.lerp(b.set(plane.x-2.2,plane.y+.7,plane.z),chase);
    const land=smoothstep(p,.5,.7), wide=smoothstep(p,.76,.94);
    eye.lerp(a.set(lerp(80,99,wide),lerp(6.5,9.5,wide),lerp(31,54,wide)),land);
    look.lerp(b.set(lerp(66,82,wide),lerp(5.6,8.4,wide),0),land);
    if(compact){
      // Portrait screens: step back and aim high, so the city sits under the text.
      const grounded=1-chase*(1-land);
      eye.z+=grounded*14;look.y+=lerp(1.6,7.5,grounded);look.x+=grounded*lerp(6,9,wide*land);eye.x+=grounded*3;
    }
    camera.position.copy(eye);camera.lookAt(look);

    sun.current.color.lerpColors(sky.from.sun,sky.to.sun,dusk);
    sun.current.intensity=lerp(3.1,1.9,dusk);
    fill.current.intensity=lerp(1.75,1.5,dusk);
    fill.current.color.lerpColors(sky.from.horizon,sky.to.fill,dusk);
    const focus=lerp(0,lerp(74,92,wide),land);
    sun.current.position.set(focus+lerp(-18,-26,dusk),lerp(26,12,dusk),lerp(22,20,dusk));
    sun.current.target.position.set(focus,0,-3);sun.current.target.updateMatrixWorld();
  });

  return <>
    <fog attach="fog" args={[DAY.horizon,46,135]} />
    <hemisphereLight ref={fill} args={[DAY.horizon,'#cfd3d6',1.75]} />
    <directionalLight ref={sun} castShadow shadow-mapSize={compact?[1024,1024]:[2048,2048]} shadow-bias={-.0004} shadow-normalBias={.04} shadow-radius={5}>
      <orthographicCamera attach="shadow-camera" args={[-34,34,24,-14,1,90]} />
    </directionalLight>
    <Sky sky={sky} />
    {['singapore','abudhabi','dubai'].map((kind,i)=><City key={kind} kind={kind} groupRef={cities[i]} />)}
    <Waterfront compact={compact} sky={sky} />
    <Flight position={position} />
  </>;
}

export default function CityJourneyScene({ visible, onReady, onFailure, ...props }) {
  return <Canvas shadows="soft" dpr={[1,props.compact?1.5:1.75]} camera={{position:[13,7,33],fov:props.compact?46:36,near:.5,far:400}} frameloop={visible?'always':'never'} gl={{alpha:false,antialias:true,powerPreference:'high-performance'}}
    onCreated={({gl})=>{gl.toneMapping=THREE.NeutralToneMapping;gl.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();onFailure();},{once:true});requestAnimationFrame(onReady);}}>
    <World {...props} />
  </Canvas>;
}
