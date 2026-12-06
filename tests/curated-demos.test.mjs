import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Script } from 'node:vm';
import { ROOT } from '../scripts/lib/catalog.mjs';

const curated=[
  {id:'gr8r-task-workbench',events:['task-search','task-list','task-board','create-dialog','data-view','data-accent','density']},
  {id:'desktop-shell-lab',events:['command-dialog','role="separator"','data-edge="left"','data-edge="right"','toggle-inspector','data-page']},
  {id:'studio-project-workbench',events:['activity-rail','bottom-resizer','command-dialog','data-task-select','data-complete','inspector-status','task-dialog','aria-activedescendant','aria-autocomplete="list"','event.isComposing','keyCode===229','setPaneWidth','aria-valuetext','setBottomHeight','getClientRects','command-option-','prefers-reduced-motion']},
  {id:'message-motion-lab',events:['messages','message-input','easing','duration','pointermove','toggleReaction','prefers-reduced-motion']},
  {id:'command-palette',events:['palette:select','aria-activedescendant','aria-selected','compositionend','No commands found','prefers-reduced-motion']},
  {id:'inertia-throw-lab',events:['pointerdown','pointermove','setPointerCapture','elasticClamp','springK','aria-live','prefers-reduced-motion','motion.dev/docs/react-drag']},
  {id:'spring-cursor-lab',events:['pointermove','pointerleave','springStep','snapPull','hoverScale','aria-live','prefers-reduced-motion','motion.dev/docs/react-use-spring']},
  {id:'sticky-scrollytelling-lab',events:['IntersectionObserver','rootMargin','stickyTop','stepHeight','goToStep','aria-live','prefers-reduced-motion','github.com/russellsamora/scrollama']},
  {id:'flip-grid-lab',events:['flipRearrange','firstRects','getBoundingClientRect','stagger','exitScale','aria-live','prefers-reduced-motion','motion.dev/docs/react-layout-animations']},
  {id:'chart-brush-lab',events:['brushSelection','snapHours','handleWidth','pointerdown','pointermove','setPointerCapture','dblclick','aria-live','prefers-reduced-motion','d3js.org/d3-brush']},
  {id:'inline-edit-lab',events:['startEdit','commitEdit','cancelEdit','undoLast','validateField','saveDelayMs','undoWindowMs','aria-live','prefers-reduced-motion','carbondesignsystem.com/patterns/forms-pattern']},
  {id:'drop-upload-lab',events:['handleDrop','validateFile','enqueueFiles','pumpQueue','pauseItem','cancelItem','retryItem','totalProgress','dragDepth','aria-live','prefers-reduced-motion','carbondesignsystem.com/components/file-uploader']},
  {id:'multi-step-form-lab',events:['validateStep','goToStep','jumpToStep','saveDraft','restoreDraft','discardDraft','localStorage','aria-current','aria-live','prefers-reduced-motion','carbondesignsystem.com/components/progress-indicator']},
  {id:'virtual-scroll-lab',events:['getVirtualRange','renderWindow','scrollToIndex','prependRows','anchorScroll','overscan','aria-activedescendant','aria-setsize','aria-posinset','aria-live','prefers-reduced-motion','tanstack.com/virtual/latest/docs/api/virtualizer']},
  {id:'modal-dialog-lab',events:['openDialog','closeTopDialog','trapTabKey','focusStack','setBackgroundInert','lockScroll','returnFocus','aria-modal','aria-labelledby','aria-live','prefers-reduced-motion','w3.org/WAI/ARIA/apg/patterns/dialog-modal']},
  {id:'cascade-tree-lab',events:['toggleNode','setSubtreeChecked','syncAncestors','nodeState','applySearch','onTreeKeydown','aria-multiselectable','aria-checked','mixed','aria-expanded','aria-live','prefers-reduced-motion','w3.org/WAI/ARIA/apg/patterns/treeview']},
  {id:'kanban-drag-lab',events:['startPointerDrag','computeDropTarget','moveCard','pickUpCard','moveCarryTarget','dropCarriedCard','cancelCarry','autoScrollStep','isColumnFull','wipLimit','aria-live','prefers-reduced-motion','atlassian.design/components/pragmatic-drag-and-drop']},
  {id:'rich-text-toolbar-lab',events:['syncToolbarState','selectionchange','toggleInlineMark','wrapRange','splitUnwrap','setBlockFormat','clearFormatting','pendingMarks','pushHistory','undoEdit','redoEdit','onToolbarKeydown','aria-pressed','role="toolbar"','aria-live','prefers-reduced-motion','w3.org/WAI/ARIA/apg/patterns/toolbar']},
  {id:'mention-completion-lab',events:['detectTrigger','filterMembers','positionPopup','insertMention','adjacentChip','deleteChip','refreshSummary','serializeEditor','suppressedKey','compositionstart','aria-expanded','aria-activedescendant','role="listbox"','aria-live','prefers-reduced-motion','w3.org/WAI/ARIA/apg/patterns/combobox']},
  {id:'diff-viewer-lab',events:['computeLineDiff','lcsOps','pairWordDiff','tokenize','buildRows','renderSplit','renderUnified','syncPaneScroll','goToHunk','expandedFolds','ignoreWhitespace','contextLines','aria-live','prefers-reduced-motion','github.com/kpdecker/jsdiff']},
  {id:'week-schedule-lab',events:['layoutDayEvents','findConflicts','candidateConflicts','snapMinutes','startPointerDrag','updateDragPreview','commitEventChange','resizeEvent','onEventKeydown','renderCalendar','renderNowLine','visibleDays','rejectConflicts','aria-live','prefers-reduced-motion','fullcalendar.io/docs/event-dragging-resizing']},
  {id:'merge-conflict-lab',events:['resolveConflict','resetConflict','buildResult','conflictLines','unresolvedCount','goToConflict','acceptAll','renderConflicts','renderResult','bothOrder','showBase','aria-live','prefers-reduced-motion','code.visualstudio.com/docs/sourcecontrol/merge-conflicts']},
  {id:'permission-matrix-lab',events:['applyGrant','applyRevoke','dependencyClosure','dependentsClosure','computeChanges','brokenDependencies','syncHeaders','aggregateState','toggleRow','toggleColumn','onGridKeydown','saveChanges','undoAll','dependencyLink','role="grid"','aria-live','prefers-reduced-motion','w3.org/WAI/ARIA/apg/patterns/grid']},
  {id:'faceted-filter-lab',events:['commitFilters','matchesState','applyFilters','facetCount','activeConditions','withoutCondition','relaxSuggestions','removeCondition','clearAllFilters','clearDimension','undoFilters','redoFilters','serializeHash','restoreFromHash','copyShareLink','tagMode','aria-live','prefers-reduced-motion','carbondesignsystem.com/patterns/filtering']},
  {id:'notification-center-lab',events:['unreadCount','markRead','deleteItems','undoLast','undoStack','simulateArrival','setAutoArrival','grouped','visibleItems','hiddenNew','onItemKeydown','aria-live','prefers-reduced-motion','carbondesignsystem.com/building-blocks/core/patterns/notifications']},
  {id:'image-crop-lab',events:['clampCrop','startCropDrag','moveCropDrag','endCropDrag','onCropKeydown','setRatio','confirmCrop','cropPixels','setPointerCapture','role="slider"','aria-valuetext','aria-live','prefers-reduced-motion','github.com/fengyuanchen/cropperjs']},
  {id:'import-mapping-lab',events:['autoMapColumns','similarityScore','mappingConflicts','missingRequired','validateRows','validateCell','rowOutcome','renderPreview','goToErrorRow','simulateImport','strictMode','aria-live','prefers-reduced-motion','github.com/beamworks/react-csv-importer']},
  {id:'gantt-lab',events:['startTaskDrag','moveTaskDrag','endTaskDrag','cascadeShift','findConflicts','criticalPath','fixConflicts','onBarKeydown','renderGantt','renderDependencies','autoShift','aria-live','prefers-reduced-motion','github.com/frappe/gantt']},
  {id:'pivot-table-lab',events:['moveField','canDrop','computePivot','aggregateCell','filteredRows','orderedKeys','reorderInZone','summaryText','drop-hot','aria-live','prefers-reduced-motion','github.com/nicolaskruchten/pivottable']},
  {id:'flow-graph-lab',events:['validateConnection','connectNodes','findSnapTarget','reaches','topoOrder','deleteSelected','pushHistory','undo','redo','screenToWorld','fitView','zoomAt','aria-live','prefers-reduced-motion','github.com/xyflow/xyflow']},
  {id:'map-cluster-lab',events:['generateStores','clusterMarkers','visibleBounds','zoomToBounds','spiderfyCluster','zoomToShowLayer','selectStore','highlightStore','renderList','syncListSelection','fitMap','zoomAt','panBy','aria-live','prefers-reduced-motion','github.com/Leaflet/Leaflet.markercluster']},
  {id:'audio-waveform-lab',events:['generatePeaks','clampSelection','snapTime','timeToX','xToTime','startDrag','moveDrag','endDrag','advancePlayhead','togglePlay','setSelection','clearSelection','selectChapter','zoomAt','renderWaveform','formatTime','aria-live','prefers-reduced-motion','github.com/katspaugh/wavesurfer.js']},
  {id:'undo-history-lab',events:['executeCommand','mergeIntoCurrent','jumpToNode','undoCommand','redoCommand','pruneHistory','undoDepth','redoDepth','renderTimeline','renderCanvas','startDrag','preferredChild','aria-live','prefers-reduced-motion','codemirror.net/docs/ref']},
  {id:'multi-cursor-lab',events:['mergeRanges','normalizeSelections','applyEdit','replaceSelections','deleteSelections','wordAt','occurrencesOf','selectNextOccurrence','selectAllOccurrences','addCursor','columnSelect','collapseToMain','moveSelections','posToLineCol','lineColToPos','renderEditor','aria-live','prefers-reduced-motion','codemirror.net/docs/ref']},
  {id:'video-timeline-lab',events:['validatePlacement','snapTime','startClipDrag','moveClipDrag','endClipDrag','splitAtPlayhead','deleteSelected','addClipAtPlayhead','nudgeClip','onClipKeydown','advancePlayhead','togglePlay','setPlayhead','renderTimeline','timeToX','xToTime','aria-live','prefers-reduced-motion','github.com/OpenCut-app/OpenCut']},
  {id:'whiteboard-freehand-lab',events:['smoothPoints','recognizeShape','strokeWidthFor','finishStroke','eraseAt','strokeHit','exportSvg','pushHistory','undoStroke','redoStroke','renderBoard','setTool','demoStrokes','aria-live','prefers-reduced-motion','github.com/excalidraw/excalidraw']},
  {id:'collab-cursor-lab',events:['mapOffset','applyRemoteEdit','presenceState','sweepPresence','scheduleEvent','flushPending','tickPeers','movePeer','selectPeer','renderDocument','renderPresence','localEdit','followId','aria-live','prefers-reduced-motion','github.com/yjs/y-protocols']},
  {id:'spreadsheet-formula-lab',events:['parseRefs','evaluateAll','evaluateFormula','tokenize','refCells','dependentsOf','startEdit','commitEdit','cancelEdit','insertRefText','cycleRefType','previewDraft','renderGrid','renderFormulaBar','role="grid"','aria-live','prefers-reduced-motion','github.com/dream-num/univer']},
  {id:'email-thread-lab',events:['toggleThread','toggleQuote','setAllThreads','setAllQuotes','unreadCount','threadUnread','quoteSummary','quoteLineCount','toggleSelect','applyChange','batchArchive','batchMarkRead','undoLast','visibleThreads','onThreadKeydown','aria-expanded','aria-live','prefers-reduced-motion','w3.org/WAI/ARIA/apg/patterns/disclosure']},
  {id:'search-suggest-lab',events:['buildGroups','highlightMatches','scheduleSearch','runSearch','moveActive','setActive','confirmSearch','confirmEntry','pushRecent','removeRecent','clearRecent','onInputKeydown','keywords','matchItem','aria-activedescendant','aria-expanded','aria-live','prefers-reduced-motion','w3.org/WAI/ARIA/apg/patterns/combobox']},
  {id:'month-calendar-lab',events:['monthGrid','layoutWeek','setSelection','createEvent','deleteEvent','undoLast','shiftMonth','moveFocus','cellDateFromPoint','expandedWeeks','role="grid"','aria-selected','aria-live','prefers-reduced-motion','fullcalendar.io/docs/month-view']},
  {id:'order-timeline-lab',events:['nodeState','etaTime','remainingHours','progressPercent','advanceNode','injectException','resolveException','toggleNode','onNodeKeydown','renderTimeline','exceptionDelayHours','aria-current','aria-expanded','role="progressbar"','aria-live','prefers-reduced-motion','carbondesignsystem.com/building-blocks/core/patterns/status-indicators']},
  {id:'price-range-lab',events:['setRange','snapValue','renderHistogram','hits','medianOf','priceFromPointer','startDrag','moveDrag','endDrag','onThumbKeydown','parsePriceInput','commitInput','announceRange','generateProducts','role="slider"','aria-valuemin','aria-valuemax','aria-live','prefers-reduced-motion','w3.org/WAI/ARIA/apg/patterns/slider-multithumb']},
  {id:'seat-map-lab',events:['buildSeats','zoneOf','aisleAfter','findBestRun','recommended','toggleSeat','applyRecommendation','lockSelection','releaseLock','expireLock','paySelection','tickLock','simulateOthers','moveFocus','onSeatKeydown','totalPrice','renderSeats','renderSummary','role="grid"','aria-pressed','aria-live','prefers-reduced-motion','w3.org/WAI/ARIA/apg/patterns/grid']},
  {id:'coupon-promo-lab',events:['formatMoney','cartSubtotal','eligibleSubtotal','promoDiscount','thresholdProgress','conflictsOf','evaluateSelection','findBestCombination','topUpSuggestion','togglePromo','replaceWith','applyBest','renderCart','renderPromos','renderSummary','progressbar','aria-live','prefers-reduced-motion','carbondesignsystem.com/patterns/overview']},
  {id:'activity-rings-lab',events:['ratioOf','percentOf','ringSegments','isDayComplete','currentStreak','weeklySummary','advanceToday','renderDays','renderRings','renderGoals','renderTrend','selectDay','doAdvance','role="progressbar"','aria-live','prefers-reduced-motion','carbondesignsystem.com/data-visualization/simple-charts']},
  {id:'podcast-queue-lab',events:['advancePlayback','remainingSeconds','chapterAt','moveInQueue','moveEpisode','pinEpisode','moveToLater','removeEpisode','undoRemove','playEpisode','togglePlay','seekTo','nextEpisode','setRate','setSleep','startDownload','tickDownloads','startDrag','onRowKeydown','formatClock','renderQueue','renderPlayer','aria-live','prefers-reduced-motion','carbondesignsystem.com/building-blocks/core/patterns/status-indicators']},
  {id:'smart-home-lab',events:['applyScene','sceneMatches','toggleDevice','setDeviceValue','simulateSensor','applyAutomation','devicePower','totalPower','roomPower','tickEnergy','undoLast','snapshotDevices','renderRooms','renderScenes','renderRules','renderStats','aria-checked','aria-live','prefers-reduced-motion','github.com/home-assistant/frontend']},
  {id:'prize-wheel-lab',events:['drawPrize','weightedPick','pityPool','isPityDraw','applyResult','rarityStats','sectorAngles','targetRotation','spinWheel','finishSpin','addChances','resetDemo','renderWheel','renderOdds','renderHistory','renderStats','role="progressbar"','aria-live','prefers-reduced-motion','carbondesignsystem.com/patterns/overview']},
  {id:'flight-checkin-lab',events:['validateStep','goStep','seatZone','seatFee','toggleSeat','baggageFee','totalFee','confirmCheckin','cancelCheckin','onSeatKeydown','tickCountdown','renderSteps','aria-live','prefers-reduced-motion','w3.org/WAI/ARIA/apg/patterns/grid']},
  {id:'pet-adoption-lab',events:['matchesFilters','filterPets','sortPets','toggleFavorite','toggleCompare','compareRows','renderPets','renderCompare','validateStep','goStep','startApply','submitApplication','advanceReview','withdrawApplication','avatarSvg','ageLabel','aria-live','prefers-reduced-motion','carbondesignsystem.com/patterns/overview']},
  {id:'telehealth-lab',events:['filterDoctorsByDept','estimatedWaitMinutes','rxItemsFor','computeBill','selectDoctor','startQueue','tickQueue','cancelQueue','admitPatient','pushMessage','doctorSay','chooseQuickReply','sendMessage','finishConsult','renderDoctors','renderQueue','renderChat','renderPrescription','choosePharmacy','confirmPickup','aria-live','prefers-reduced-motion','carbondesignsystem.com/patterns/overview']},
];

for(const item of curated){
  test('手工精选 '+item.id+' 可独立解析且具有真实交互结构',async()=>{
    const content=await readFile(join(ROOT,'demos/curated',item.id,'index.html'),'utf8');
    assert.match(content,/<!doctype html>/i);
    assert.match(content,/<meta name="viewport"/i);
    assert.match(content,/<style>/);
    assert.match(content,/TUNING/);
    assert.match(content,/@media\s*\(prefers-reduced-motion\s*:\s*reduce\)/);
    assert.ok(!/<script\b[^>]*\bsrc\s*=/i.test(content),'手工实验不应该引入外部 JS');
    assert.ok(!/\bfetch\s*\(/.test(content),'独立交互实验不应意外调用网络');
    const scripts=[...content.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
    assert.equal(scripts.length,1);
    assert.doesNotThrow(()=>new Script(scripts[0][1],{filename:item.id+'.js'}));
    for(const identifier of item.events) assert.ok(content.includes(identifier),'缺少关键交互 '+identifier);
  });
}
test('手工精选实验没有自动仓库抓取配置',async()=>{
  const doc=await readFile(join(ROOT,'docs/CURATED-LABS.md'),'utf8');
  for(const id of curated.map(x=>x.id))assert.ok(doc.includes(id));
  assert.match(doc,/不做批量仓库扫描/);
});
