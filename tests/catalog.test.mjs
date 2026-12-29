import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ROOT,checkEntry,checkCategories,inspectCatalog,formatManifest,safeRelativePath,normalizeEol} from '../scripts/lib/catalog.mjs';
import {decodeAssetManifest} from '../assets/core/catalog-manifest.js';
const cats=[{id:'component',label:'组件',symbol:'◩'},{id:'reference',label:'参考',symbol:'⌘'}];
const base={id:'sample-button',title:'示例按钮',description:'按钮示例',type:'component',source:'local',tags:['组件'],technologies:['HTML'],license:'原创示例',preview:'demos/components/sample-button/index.html',code:'demos/components/sample-button/index.html',created:'2026-11-21',featured:false,copyable:true,cover:'warm'};
test('分类可扩展但不可重复或使用保留 ID',()=>{
  assert.deepEqual(checkCategories(cats),[]);
  assert.ok(checkCategories([...cats,cats[0]]).length);
  assert.ok(checkCategories([{id:'all',label:'全部',symbol:'◇'}]).length);
});
test('本地和外部资产元数据协议',()=>{
  assert.deepEqual(checkEntry(base,cats,'sample-button.json'),[]);
  const ext={...base,source:'external',type:'reference',url:'https://github.com/weepwood/UI-Vault'};
  delete ext.preview;delete ext.code;delete ext.copyable;
  assert.deepEqual(checkEntry(ext,cats,'sample-button.json'),[]);
  assert.ok(checkEntry({...ext,url:'javascript:alert(1)'},cats).length);
  assert.ok(checkEntry({...base,source:'external',url:'https://example.org'},cats).length);
});
test('外部链接桥接必须显式启用且仅用于在线外部站点',()=>{
  const bridge={...base,source:'external',type:'reference',url:'https://github.com/example/demo',siteUrl:'https://example.org/',externalLinkBridge:true};
  delete bridge.preview;delete bridge.code;delete bridge.copyable;
  assert.deepEqual(checkEntry(bridge,cats),[]);
  assert.ok(checkEntry({...bridge,externalLinkBridge:'yes'},cats).some(x=>x.includes('externalLinkBridge')));
  assert.ok(checkEntry({...bridge,siteUrl:undefined},cats).some(x=>x.includes('externalLinkBridge')));
});
test('禁止路径穿越或外部协议',()=>{
  assert.equal(safeRelativePath('demos/components/a/index.html','demos/'),true);
  for(const path of ['demos/../content/private.txt','demos/x/../../.env','demos\\x','https://example.com','/demos/x','demos//x','demos/x?key=abc'])
    assert.equal(safeRelativePath(path,'demos/'),false,path);
});
test('禁止不存在的日期',()=>{assert.ok(checkEntry({...base,created:'2026-02-30'},cats).length);});
test('清单生成顺序稳定',()=>{const a=[{id:'z'},{id:'a'}];assert.equal(formatManifest(a),formatManifest([...a].reverse()));});
test('既有清单同步且 Demo 存在',async()=>{
  const c=await inspectCatalog();
  assert.deepEqual(c.errors,[]);
  assert.ok(c.items.length>=9);
  assert.ok(c.items.filter(x=>x.source==='local').length>=4);
  assert.equal(normalizeEol(await readFile(join(ROOT,'content/assets.json'),'utf8')),c.manifest);
});

test('手工精调元数据必须为本地 Demo、指定有效阶段与安全指南',()=>{
  const entry={...base,curated:true,curationStage:'draft',tuningGuide:'docs/CURATED-LABS.md',tuningPoints:['交互状态','对比度']};
  assert.deepEqual(checkEntry(entry,cats,'sample-button.json'),[]);
  assert.ok(checkEntry({...entry,source:'external',url:'https://example.com'},cats).some(x=>x.includes('手工精选')));
  assert.ok(checkEntry({...entry,curationStage:'done'},cats).some(x=>x.includes('手工精调状态')));
  assert.ok(checkEntry({...entry,tuningGuide:'docs/../secret.md'},cats).some(x=>x.includes('tuningGuide')));
  assert.ok(checkEntry({...entry,tuningPoints:[]},cats).some(x=>x.includes('tuningPoints')));
});
test('手工精选 Demo 均在独立目录且带人工精调说明',async()=>{
  const result=await inspectCatalog();
  assert.deepEqual(result.errors,[]);
  const curated=result.items.filter(x=>x.curated);
  const ids=['command-palette','desktop-shell-lab','studio-project-workbench','gr8r-task-workbench','message-motion-lab','rare-interactions','inertia-throw-lab','spring-cursor-lab','sticky-scrollytelling-lab','flip-grid-lab','chart-brush-lab','inline-edit-lab','drop-upload-lab','multi-step-form-lab','virtual-scroll-lab','modal-dialog-lab','cascade-tree-lab','kanban-drag-lab','rich-text-toolbar-lab','mention-completion-lab','diff-viewer-lab','week-schedule-lab','merge-conflict-lab','permission-matrix-lab','faceted-filter-lab','notification-center-lab','image-crop-lab','import-mapping-lab','gantt-lab','pivot-table-lab','flow-graph-lab','map-cluster-lab','audio-waveform-lab','undo-history-lab','multi-cursor-lab','video-timeline-lab','spreadsheet-formula-lab','whiteboard-freehand-lab','collab-cursor-lab','email-thread-lab','search-suggest-lab','month-calendar-lab','order-timeline-lab','price-range-lab','seat-map-lab','coupon-promo-lab','activity-rings-lab','podcast-queue-lab','smart-home-lab','prize-wheel-lab','flight-checkin-lab','pet-adoption-lab','telehealth-lab','secondhand-inspection-lab','online-course-lab','rental-viewing-lab','personal-training-lab','online-meeting-lab','housekeeping-lab','car-maintenance-lab','prescription-refill-lab','pet-boarding-lab','fitness-live-lab','moving-service-lab','legal-consult-lab','wedding-planning-lab','counseling-lab','renovation-lab','translation-lab','appliance-repair-lab','florist-lab','pet-medical-lab','eyewear-lab','photography-lab','music-practice-lab','tutoring-lab','pet-grooming-lab','dance-course-lab','calligraphy-lab','yoga-course-lab','go-game-lab','painting-lab','xiangqi-lab','piano-practice-lab','coding-lab','chess-lab','guitar-practice-lab','mental-math-lab','gomoku-lab','vocabulary-lab','sudoku-lab','minesweeper-lab','typing-lab','falling-blocks-lab','memory-match-lab','snake-lab','sliding-puzzle-lab','breakout-lab','one-stroke-lab','sokoban-lab','whack-mole-lab','rhythm-tap-lab','connect-four-lab','paddle-ball-lab','nonogram-lab','hex-minesweeper-lab','number-merge-lab','link-match-lab','two-way-stroke-lab','nonogram-race-lab','masonry-lab','parallax-lab','magnetic-hover-lab','spotlight-lab','sudoku-race-lab','anchor-nav-lab','tilt-lab','frozen-panes-lab','ripple-lab','split-pane-lab','particle-burst-lab','sticky-footer-lab','press-charge-lab','equal-height-lab','sticky-sidebar-lab','carousel-lab','rating-lab','stepper-lab','segmented-control-lab','checkbox-group-lab','switch-group-lab','tabs-lab','accordion-lab','breadcrumb-lab','pagination-lab','tooltip-lab','avatar-group-lab','tag-input-lab','count-up-lab','password-input-lab','skeleton-load-lab','count-badge-lab','date-input-lab','typewriter-lab','menu-button-lab','listbox-lab','time-input-lab','marquee-lab','feed-lab','treegrid-lab','alert-dialog-lab','scroll-reveal-lab','slider-lab','progress-bar-lab','word-reveal-lab','sortable-table-lab','meter-lab','scroll-snap-lab','toast-lab','spring-bounce-lab','color-picker-lab','day-night-lab','glitch-text-lab','lamp-glow-lab','link-preview-lab','animated-beam-lab','electric-border-lab','icon-cloud-lab','retro-grid-lab','word-rotate-lab','lens-lab','video-dialog-lab','logo-loop-lab','confetti-lab','star-border-lab','rainbow-button-lab','tweet-card-lab','flickering-grid-lab','true-focus-lab','fuzzy-text-lab','neon-gradient-card-lab','sparkles-lab','circular-text-lab','scroll-velocity-lab','shimmer-button-lab','evervault-card-lab','interactive-grid-lab','vortex-lab','curved-loop-lab','tracing-beam-lab','magnet-button-lab','wobble-card-lab','noise-overlay-lab','text-pressure-lab','spring-drawer-lab','pulse-rings-lab','cursor-glow-lab','flip-counter-lab','parallax-gallery-lab','wizard-lab','compare-slider-lab','guided-tour-lab','presence-lab','character-mix-lab','palette-context-lab','split-text-lab','sticky-card-stack-lab','hover-preview-list-lab','pinned-horizontal-scroll-lab','packet-journey-lab','pose-reference-lab','screenshot-beautify-lab','isometric-icon-lab','logo-wall-lab','otp-input-lab','number-input-lab','signature-pad-lab','angle-slider-lab','radio-group-lab','clipboard-lab','hover-card-lab','scroll-area-lab','popover-lab','combobox-lab','select-lab','field-lab','navigation-menu-lab','timer-lab','floating-panel-lab','scramble-text-lab','dock-magnify-lab','pixel-trail-lab','magnet-lines-lab','meta-balls-lab','ballpit-lab','lanyard-lab','decay-card-lab','image-trail-lab','ribbons-lab','threads-lab','gooey-nav-lab','click-spark-lab','magic-bento-lab','card-swap-lab','flowing-menu-lab','hyperspeed-lab','splash-cursor-lab','infinite-menu-lab',
    'amount-transition-lab','batch-reorder-lab','agent-approval-lab'];
  assert.deepEqual(curated.map(x=>x.id).sort(),ids.sort());
  for(const a of curated){
    assert.equal(a.source,'local');assert.equal(a.copyable,true);
    assert.equal(a.curationStage,'draft');
    assert.equal(a.tuningGuide,'docs/CURATED-LABS.md');
    assert.match(a.preview,/^demos\/curated\/[a-z0-9-]+\/index\.html$/);
    assert.ok(a.tuningPoints.length>1);
  }
});

 test('运行时拒绝空记录、重复 ID 和错误字段类型，完整目录保持兼容',async()=>{
 const {validateRuntimeCatalog}=await import('../assets/core/catalog.js');
 const assets=decodeAssetManifest(JSON.parse(await readFile(join(ROOT,'content/assets.json'),'utf8')));
 const categories=JSON.parse(await readFile(join(ROOT,'content/categories.json'),'utf8'));
 const projects=JSON.parse(await readFile(join(ROOT,'content/projects.json'),'utf8'));
 assert.doesNotThrow(()=>validateRuntimeCatalog(assets,categories,projects));
 for(const invalid of [[null],[assets[0],assets[0]],[{...assets[0],tags:'invalid'}],[{...assets[0],title:null}]]){
  assert.throws(()=>validateRuntimeCatalog(invalid,categories,projects),/格式不正确/);
 }
 });

test('运行时校验通过时返回 undefined，三份清单格式错误时抛出相同错误',async()=>{
  const {validateRuntimeCatalog}=await import('../assets/core/catalog.js');
  const project={id:'demo',name:'示例项目'};
  const external={...base,id:'reference',source:'external',url:'https://example.org/',preview:undefined,code:undefined};
  const assets=[base,external];
  assert.equal(validateRuntimeCatalog(assets,cats,[project]),undefined);
  assert.equal(validateRuntimeCatalog([],[],[]),undefined);
  for(const args of [
    [assets,null,[project]],
    [assets,[...cats,cats[0]],[project]],
    [assets,[{id:'component',label:' '}],[project]],
    [assets,cats,[project,project]],
    [assets,cats,[{...project,name:null}]],
    [[{...base,code:''}],cats,[project]],
    [[{...external,url:' '}],cats,[project]],
    [[{...base,reuseNotes:[1]}],cats,[project]],
    [[{...base,versions:{}}],cats,[project]]
  ]){
    assert.throws(()=>validateRuntimeCatalog(...args),{name:'Error',message:'资源清单格式不正确'});
  }
});
