import * as canvas from "./canvas";
import { anchorStormIconRotation, drawStormIcon, drawTrack, pruneStormIconAnchors } from "./drawing";
import * as viewer from "./mapviewwindow";
import { getMaps } from "./world/loaddata";
import { liveTick, setLiveTick, tickToFormattedDate } from "./simtime";
// import { simulationState_test, simulationRecord_test, simulation_test, TestStorm, TestStormRecord, randomSpawn_test, init as initSimulation } from "./simulation-test";
import { FakeWorldDef } from './world/worlddef';
import { WorldState, EntityID } from './world/worldstate';
import { WorldStateRecord, EntityRecord } from './world/record';
import { doWorldstep, arbitraryUserSpawn } from './world/worldstep';
import doDebugCmd from "./debug-cmd";
import { zeroPad } from "./util";

const VERSION = "Alpha v1.2";


let mapImage : HTMLImageElement;
let ready = false;

let fakeWorldDef: FakeWorldDef;
let testWorldState = new WorldState(0, []);
let testWorldStateRecord = new WorldStateRecord(0, 0, []);

getMaps().then(maps => {
    mapImage = maps.mapImage;
    if(maps.mapData !== null){
        // initSimulation({
        //     mapData: maps.mapData
        // });
        fakeWorldDef = {
            mapData: maps.mapData,
            ticksPerSynopticPoint: 6
        };
        ready = true;
    }else
        console.error("Map data failed to load");
});

let selectedStorm : EntityID | undefined;
let stormToSpawn: {latitude: number, longitude: number, wind: number} | undefined;

function iconSize(){
    const BASE_ICON_SIZE = 40;
    const MIN_ICON_SIZE = 15;
    return Math.max(MIN_ICON_SIZE / viewer.zoomAmt(), BASE_ICON_SIZE);
}

function iconRotationRate(wind: number){
    return wind * Math.PI / 52.5;
}

let running = false;
let lastUpdate = 0;
let clock = <HTMLDivElement>document.querySelector('#clock');
const TEST_START_YEAR = 2027;
const TICK_FRAME_DELAY = 10; // real time milliseconds per simulated tick (has no bearing on rendering framerate)

canvas.setDraw((ctx, time)=>{
    ctx.fillStyle = '#0A379B';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if(ready){
        viewer.drawMap(ctx, mapImage);
        const mousePos = canvas.getMousePos();
        const mouseCoord = viewer.canvasToMapCoordinate(mousePos.x, mousePos.y);

        function getSymbol(wind: number){
            let val = 'D';
            for(let t of [
                {threshold: 35, val: 'S'},
                {threshold: 65, val: '1'},
                {threshold: 85, val: '2'},
                {threshold: 100, val: '3'},
                {threshold: 115, val: '4'},
                {threshold: 140, val: '5'},
            ]){
                if(wind >= t.threshold)
                    val = t.val;
                else
                    break;
            }
            return val;
        }

        const colorScale : {[k: string]: string} = {
            'D': 'rgb(20,20,230)',
            'S': 'rgb(20,230,20)',
            '1': 'rgb(230,230,20)',
            '2': 'rgb(240,170,20)',
            '3': 'rgb(240,20,20)',
            '4': 'rgb(250,40,250)',
            '5': 'rgb(250,140,250)'
        };

        function drawTestStormTrack(testStorm: EntityID){
            // let record: TestStormRecord[];
            const record = testWorldStateRecord.entityRecordsById[testStorm];
            if(record){
                // record = <TestStormRecord[]>simulationRecord_test.get(testStorm);
                const pathRecord = (()=>{
                    let r: {latitude: number, longitude: number}[] = [];
                    for(let rec of record.attributeRecord)
                        r.push({latitude: rec.latitude, longitude: rec.longitude});
                    return r;
                })();
                const trackPathsOnCanvas = viewer.mapToCanvasPath(pathRecord, 1.5);
                for(let trackPath of trackPathsOnCanvas){
                    const trackToDraw = trackPath.map((v, j)=>{
                        const symbol = getSymbol(record.attributeRecord[j].wind);
                        const color = colorScale[symbol];
                        return {x: v.x, y: v.y, color};
                    });
                    drawTrack(ctx, trackToDraw, iconSize());
                }
            }
        }

        if(selectedStorm !== undefined)
            drawTestStormTrack(selectedStorm);
        else{
            for(let i = 0; i < testWorldState.entities.length; i++){
                drawTestStormTrack(testWorldState.entities[i].id);
            }
        }

        for(let entity of testWorldState.entities){
            const attributes = entity.attributes;
            const coords = viewer.mapToCanvasCoordinates(attributes.latitude, attributes.longitude, 1.5);
            const symbol = getSymbol(attributes.wind);
            const color = colorScale[symbol];
            const desLabel = (()=>{
                const nameAnnotation = testWorldStateRecord.entityRecordsById[entity.id]?.fetchAnnotationValue('name', testWorldState.tick);
                if(nameAnnotation !== null)
                    return nameAnnotation.toString();
                else if(attributes.numeral !== undefined)
                    return zeroPad(attributes.numeral, 3);
                else
                    return "";
            })();
            for(let c of coords){
                drawStormIcon(ctx, c.x, c.y, iconSize(), {
                    shem: Boolean(attributes.sh),
                    rotation: anchorStormIconRotation(entity.id, iconRotationRate(attributes.wind), time),
                    arms: (attributes.wind < 35) ? 0 : 2,
                    fill: color,
                    stroke: selectedStorm === entity.id ? '#FFF' : undefined,
                    classificationSymbol: {
                        text: symbol
                    },
                    designationLabel: {
                        text: desLabel,
                        fillColor: '#FFF'
                    },
                    indicatorLabel: {
                        text: `${Math.round(attributes.wind)}`,
                        fillColor: '#FFF'
                    }
                });
            }
        }
        if(stormToSpawn){
            const latitude = mouseCoord.latitude;
            const canvasCoords = viewer.mapToCanvasCoordinates(mouseCoord.latitude, mouseCoord.longitude, 1.5);
            for(let c of canvasCoords)
                drawStormIcon(ctx, c.x, c.y, iconSize(), {
                    shem: latitude < 0,
                    rotation: anchorStormIconRotation("spawn", iconRotationRate(stormToSpawn.wind), time),
                    fill: '#FFF'
                });
        }

        if(running){
            let elapsedTicksSinceLastUpdate = Math.floor((time - lastUpdate) / TICK_FRAME_DELAY);
            lastUpdate += elapsedTicksSinceLastUpdate * TICK_FRAME_DELAY;
            // simulation_test(elapsedTicksSinceLastUpdate, liveTick);
            // setLiveTick(liveTick + elapsedTicksSinceLastUpdate);
            for(let i = 0; i < elapsedTicksSinceLastUpdate; i++){
                ({state: testWorldState, record: testWorldStateRecord} = doWorldstep(testWorldState, testWorldStateRecord, fakeWorldDef));
            }
            setLiveTick(testWorldState.tick);
            if(selectedStorm && testWorldState.entitiesById[selectedStorm]){
                const selStormAttrs = testWorldState.entitiesById[selectedStorm].attributes;
                viewer.focus(selStormAttrs.latitude, selStormAttrs.longitude);
            }
            // delete dead storm records for now; plug memory leak
            let aliveStormRecords: EntityRecord[] = [];
            for(let rec of testWorldStateRecord.entityRecords){
                if(rec.deathTick === false)
                    aliveStormRecords.push(rec);
            }
            testWorldStateRecord = new WorldStateRecord(testWorldStateRecord.fromTick, testWorldStateRecord.untilTick, aliveStormRecords);
        }
        clock.innerText = tickToFormattedDate(liveTick, TEST_START_YEAR);
        pruneStormIconAnchors();
    }else{
        drawStormIcon(ctx, canvas.width/2, canvas.height/2, 300, {
            rotation: 2 * Math.PI * time / 2500,
            fill: '#00F'
        });
    }
});

canvas.handleClick((x, y)=>{
    if(ready){
        if(stormToSpawn){
            let LatLong = viewer.canvasToMapCoordinate(x, y);
            stormToSpawn.latitude = LatLong.latitude;
            stormToSpawn.longitude = LatLong.longitude;
            // stormToSpawn.sh = LatLong.latitude < 0;
            // stormToSpawn.wind = 25 + Math.random() * 15;
            // simulationState_test.push(stormToSpawn);
            let spawnId: number;
            ({state: testWorldState, record: testWorldStateRecord, spawnedEntityId: spawnId} = arbitraryUserSpawn(testWorldState, testWorldStateRecord, fakeWorldDef, {
                latitude: stormToSpawn.latitude,
                longitude: stormToSpawn.longitude
            }));
            anchorStormIconRotation(spawnId, iconRotationRate(testWorldState.entitiesById[spawnId].attributes.wind), performance.now(), anchorStormIconRotation("spawn", iconRotationRate(stormToSpawn.wind), performance.now()));
            stormToSpawn = undefined;
            spawnModeButton.innerText = 'Spawn';
        }else{
            let stormIconClicked = false;
            for(let storm of testWorldState.entities.toReversed()){
                let XY = viewer.mapToCanvasCoordinates(storm.attributes.latitude, storm.attributes.longitude, 1.5);
                for(let c of XY){
                    if(Math.hypot(x - c.x, y - c.y) < iconSize() / 2){
                        if(selectedStorm === storm.id)
                            selectedStorm = undefined;
                        else
                            selectedStorm = storm.id;
                        stormIconClicked = true;
                        break;
                    }
                }
                if(stormIconClicked)
                    break;
            }
            if(!stormIconClicked && selectedStorm)
                selectedStorm = undefined;
        }
    }
});

canvas.handleDrag((dx, dy, end)=>{
    if(ready)
        viewer.panXY(dx, dy);
});

canvas.handleScroll((amt, x, y)=>{
    if(ready)
        viewer.changeZoom(-amt, x, y);
});

canvas.handlePinch((ratio)=>{
    if(ready)
        viewer.changeZoomByRatio(1 / ratio);
});

canvas.startAnimation();

// UI stuff

const versionLink = <HTMLAnchorElement>document.querySelector('.version-str');
versionLink.innerHTML += VERSION;

// Necessary to bypass ParcelJS bundling attempt if this were in index.html
const classicLink = <HTMLAnchorElement>document.querySelector('#classic-link');
classicLink.href = "../";

const panelCollapseButton = <HTMLButtonElement>document.querySelector('#toggle-panel-collapse');
const COLLAPSED = 'collapsed';

panelCollapseButton.addEventListener('mouseup', e=>{
    let panel = <HTMLDivElement>document.querySelector('.panel');
    if(panel.classList.contains(COLLAPSED)){
        panel.classList.remove(COLLAPSED);
        panelCollapseButton.innerText = '<';
    }else{
        panel.classList.add(COLLAPSED);
        panelCollapseButton.innerText = '>';
    }
});

const spawnModeButton = <HTMLButtonElement>document.querySelector('#spawn-button');

spawnModeButton.addEventListener('mouseup', e=>{
    if(stormToSpawn){
        stormToSpawn = undefined;
        spawnModeButton.innerText = 'Spawn';
    }else{
        stormToSpawn = {
            latitude: 0,
            longitude: 0,
            // sh: false,
            wind: 35,
            // motion: {
            //     x: -12,
            //     y: 0
            // }
        };
        spawnModeButton.innerText = 'Cancel Spawn';
    }
});

function togglePause(){
    if(running){
        running = false;
        runPauseButton.innerText = 'Run';
    }else{
        lastUpdate = performance.now();
        running = true;
        runPauseButton.innerText = 'Pause';
    }
}

const runPauseButton = <HTMLButtonElement>document.querySelector('#run-pause-button');

runPauseButton.addEventListener('mouseup', e=>{
    togglePause();
});

const debugCmdLine = <HTMLInputElement>document.querySelector('#debug-cmd-line');
const debugTray = <HTMLDivElement>document.querySelector('#debug-tray');
const debugTrayOutBox = <HTMLDivElement>document.querySelector('.cmd-line-out');
const debugTrayOut = <HTMLUListElement>document.querySelector('.cmd-line-out ul');

// Use raw keycode (e.code) for all regular keybinds
document.body.addEventListener('keydown', e=>{
    if(e.target === debugCmdLine)
        return;

    if(e.code === "Space"){
        togglePause();
    }else if(e.code === "ArrowUp" && !debugTray.classList.contains(COLLAPSED)){
        debugCmdLine.focus();
        debugCmdLine.value = prevCmd;
    }else if(e.code === "Slash"){
        if(debugTray.classList.contains(COLLAPSED))
            debugTray.classList.remove(COLLAPSED);
        debugCmdLine.focus();
    }else
        return;

    e.preventDefault();
});

let prevCmd = '';

// Use user keyboard layout (e.key) for debug tray keybinds
debugCmdLine.addEventListener('keydown', e=>{
    if(e.key === "ArrowUp"){
        debugCmdLine.value = prevCmd;
        e.preventDefault();
        return;
    }else if(e.key === "Enter"){
        prevCmd = debugCmdLine.value;
        const cmdOut = doDebugCmd(debugCmdLine.value);
        if(cmdOut !== ""){
            const li = document.createElement('li');
            li.innerText = cmdOut;

            debugTrayOut.appendChild(li);
            debugTrayOutBox.scrollTop = debugTrayOutBox.scrollHeight - debugTrayOutBox.clientHeight;
        }
    }else if(e.key !== "Escape")
        return;

    debugCmdLine.value = '';
    debugCmdLine.blur();
    e.preventDefault();
});

const debugButton = <HTMLButtonElement>document.querySelector('#debug-button');

debugButton.addEventListener('mouseup', e=>{
    for(let i = 0; i < 5 && testWorldState.entities.length < 100; i++)
        ({state: testWorldState, record: testWorldStateRecord} = arbitraryUserSpawn(testWorldState, testWorldStateRecord, fakeWorldDef));
});
