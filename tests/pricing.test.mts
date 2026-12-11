import test from 'node:test';
import assert from 'node:assert/strict';
import {kitchenCost,kitchenDefault,kitchenPlan,legacyKitchenDefault,normalizeKitchen,islandPosition,normalizeWardrobe,doorCount,dim,overlapsKitchenWindow,wallSwitchPosition,runPose} from '../src/pricing.ts';
import {budgetOption,fromArea,opening} from '../src/kitchen-layout.ts';
test('sink, hob and hood are present in the starting configuration',()=>{
  const plan=kitchenPlan(kitchenDefault);
  assert.ok(kitchenDefault.hood);
  assert.equal(kitchenDefault.layout,'corner');
  assert.ok(plan.runs[0].modules.some(item=>item.kind==='sink'&&item.corner));
  assert.ok(plan.runs[0].modules.some(item=>item.kind==='hob'));
  assert.deepEqual(plan.missing,[]);
});
test('all supported plans use bounded, non-overlapping modules',()=>{
  for(const layout of ['straight','corner','u','island'] as const)for(const width of [1200,2900,3900,6500]){
    const config=normalizeKitchen({layout,a:width,appliances:['hob','dishwasher','washer','fridge','microwave']});
    const {runs}=kitchenPlan(config);
    assert.ok(runs.some(r=>r.modules.some(m=>m.kind==='sink')));
    assert.ok(runs.some(r=>r.modules.some(m=>m.kind==='hob')));
    for(const run of runs){
      assert.ok(run.modules.every((m,i)=>m.width>=0&&(i===0||m.start>=run.modules[i-1].start+run.modules[i-1].width-.001)));
      assert.ok(Math.abs(run.modules.reduce((n,m)=>n+m.width,0)-run.length)<.001);
    }
    const estimate=kitchenCost(config);
    assert.ok(estimate.min<estimate.price&&estimate.price<estimate.max);
    assert.equal(estimate.price,estimate.items.reduce((n,item)=>n+item.value,0));
  }
});
test('fixtures move between free positions and the request survives normalization',()=>{
  const config=normalizeKitchen({layout:'corner',a:3400,b:2200,positions:{sink:{run:1,position:72},hob:{run:0,position:70}}});
  const moved=kitchenPlan(config);
  assert.equal(moved.runs[1].modules.find(m=>m.kind==='sink')?.width,540);
  assert.deepEqual(normalizeKitchen(config),config);
  assert.equal(opening(1500,100,3200).x,750);
});
test('adding a dishwasher compacts fragmented space when there is room on the same wall',()=>{
  const config=normalizeKitchen({...legacyKitchenDefault,positions:{sink:{run:0,position:30},hob:{run:0,position:70},dishwasher:{run:0,position:50}},appliances:['hob','dishwasher']});
  const plan=kitchenPlan(config);
  assert.equal(plan.missing.length,0);
  const fixtures=plan.runs[0].modules.filter(m=>m.kind!=='cabinet');
  assert.equal(fixtures.length,3);
  assert.ok(fixtures.every((m,i)=>i===0||m.start>=fixtures[i-1].start+fixtures[i-1].width));
});
test('drawer counts, round sink range and per-module dimensions are validated',()=>{
  const configuration=normalizeKitchen({...legacyKitchenDefault,a:5200,roundSink:true,sinkWidth:650,storage:'custom',cabinetOverrides:{'0:0':'drawers'},cabinetDetails:{'0:0':{count:4,face:550,flap:'lift'}}});
  assert.equal(configuration.sinkWidth,480);
  assert.equal(configuration.cabinetDetails['0:0'].count,4);
  assert.ok(configuration.cabinetDetails['0:0'].face*4<configuration.workHeight);
  assert.equal(kitchenPlan(configuration).individualDrawers,4);
  assert.ok(kitchenCost(configuration).price>kitchenCost({...configuration,cabinetOverrides:{}}).price);
});
test('area sizing, island movement and budget keep mandatory hardware',()=>{
  const compact=fromArea(kitchenDefault,8);
  assert.ok(Math.abs(compact.a*compact.roomDepth/1e6-8)<.2);
  assert.ok(compact.approximate);
  const position=islandPosition(normalizeKitchen({...compact,layout:'island',islandGap:1200,islandOffset:1800}));
  assert.ok(position.x<1800&&position.z>1800);
  const plan=budgetOption(normalizeKitchen({material:'veneer',top:'quartz'}),150000);
  assert.equal(plan.config.sink,true);assert.ok(plan.config.appliances.includes('hob'));
  assert.ok(plan.estimate.price<kitchenCost({material:'veneer',top:'quartz'}).price);
});
test('changing one cabinet width leaves fixtures and total run length unchanged',()=>{
  const config=normalizeKitchen({a:4300,positions:{sink:{run:0,position:10},hob:{run:0,position:25}}});
  const initial=kitchenPlan(config).runs[0];
  const selected=initial.modules.find(m=>m.id&&m.resizable);
  assert.ok(selected?.id&&selected.resizable);
  const width=Math.min(730,selected.resizable.max);
  const changed=kitchenPlan(normalizeKitchen({...config,cabinetDetails:{[selected.id]:{count:1,face:240,width,flap:'hinge'}}})).runs[0];
  assert.equal(changed.modules.find(m=>m.id===selected.id)?.width,width);
  assert.deepEqual(changed.modules.filter(m=>m.kind!=='cabinet'),initial.modules.filter(m=>m.kind!=='cabinet'));
  assert.ok(Math.abs(changed.modules.reduce((n,m)=>n+m.width,0)-changed.length)<.001);
});
test('wardrobe continues to support two sections and two sliding leaves',()=>{
  const model=normalizeWardrobe({w:3500,h:2400,d:700,doors:'slide',count:2,leaves:2,mirror:'left'});
  assert.equal(model.count,2);assert.equal(doorCount(model),2);
  assert.equal(dim('',1,10,5),5);
});

test('corner sink occupies the reserved shared corner on either side',()=>{
  for(const [side,position] of [['left',0],['right',100]] as const){
    const config=normalizeKitchen({layout:'corner',cornerSide:side,positions:{sink:{run:0,position}}});
    const {runs}=kitchenPlan(config);
    assert.ok(runs[0].modules.some(m=>m.kind==='sink'&&m.corner));
    assert.equal(runs[1].side,side);
    assert.equal(Math.sign(runPose(config,runs[1],1).x),side==='left'?-1:1);
  }
});
test('window exclusion, relocated switch and cabinet height affect the model data',()=>{
  const config=normalizeKitchen({a:4400,towers:1,positions:{hob:{run:0,position:72},'tower-1':{run:0,position:0}},windowWidth:900,windowAt:72});
  const run=kitchenPlan(config).runs[0];
  const hob=run.modules.find(m=>m.kind==='hob');
  assert.ok(hob&&overlapsKitchenWindow(config,run,hob));
  const position=wallSwitchPosition(config,run);
  assert.ok(position!==null&&position>-config.a/2+600);
  assert.ok(kitchenCost({...config,upperHeight:950}).price>kitchenCost({...config,upperHeight:400}).price);
});
