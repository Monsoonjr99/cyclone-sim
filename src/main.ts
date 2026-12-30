import * as canvas from "./canvas";
import { anchorStormIconRotation, drawStormIcon, drawTrack, pruneStormIconAnchors, drawColoredSquareGrid } from "./drawing";
import * as viewer from "./mapviewwindow";
import { tickToFormattedDate } from "./simtime";
import { loadWorld, world, EntityID, World } from './world';
import doDebugCmd from "./debug-cmd";
import { zeroPad } from "./util";

const VERSION = "Alpha v1.3.1";


loadWorld();

let selectedStorm : EntityID | undefined;
let stormToSpawn: {latitude: number, longitude: number, wind: number} | undefined;

function iconSize(){
    const BASE_ICON_SIZE = 40;
    const MIN_ICON_SIZE = 15;
    return Math.max(MIN_ICON_SIZE / viewer.zoomAmt(), BASE_ICON_SIZE);
}

function tickDelay(){
    return BASE_TICK_DELAY / Math.pow(2, speedSetting);
}

function iconRotationRate(wind: number){
    return wind * Math.PI / 52.5;
}

function advanceWorldAndFollow(world: World, steps?: number){
    world.advance(steps);
    viewTick = world.tick;
    if(selectedStorm !== undefined){
        const e = world.getEntityById(selectedStorm);
        if(e){
            const selStormAttrs = e.attributes;
            viewer.focus(selStormAttrs.latitude, selStormAttrs.longitude);
        }
    }
}

let running = false;
let viewTick = 0;
let lastUpdate = 0;
let speedSetting = 0;
let mapLayerEnabled = false;
let clock = <HTMLDivElement>document.querySelector('#clock');
const TEST_START_YEAR = 2027;
const BASE_TICK_DELAY = 30; // real time milliseconds per simulated tick at default speed (has no bearing on rendering framerate)


canvas.setDraw((ctx, layers, time)=>{
    ctx.fillStyle = '#0A379B';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if(world){
        viewer.drawMap(ctx, world.displayMap);
        const mousePos = canvas.getMousePos();
        const mouseCoord = viewer.canvasToMapCoordinate(mousePos.x, mousePos.y);

        // map layer render test
        const mapLayer = layers[0];
        if(mapLayer && mapLayerEnabled){
            mapLayer.ctx.clearRect(0, 0, mapLayer.cvs.width, mapLayer.cvs.height);
            viewer.drawMap(mapLayer.ctx, world.mapLayerOceanMask);
            mapLayer.ctx.globalCompositeOperation = "source-atop";
            const cellSizeGeo = viewer.zoomAmt() < 0.1 ? 0.5 : viewer.zoomAmt() < 0.25 ? 1.25 : viewer.zoomAmt() < 0.5 ? 2.5 : 5;
            const gridParams = viewer.getGridParams(cellSizeGeo);
            const SSTGridColors: string[] = [];
            for(let i = 0; i < gridParams.cols * gridParams.rows; i++){
                const lat = gridParams.NWCellCenter.latitude - cellSizeGeo * Math.floor(i / gridParams.cols);
                const long = gridParams.NWCellCenter.longitude + cellSizeGeo * (i % gridParams.cols);
                SSTGridColors.push(world.fakeSSTMapLayerDisplay(lat, long, viewTick));
            }
            drawColoredSquareGrid(mapLayer.ctx, gridParams.topLeftXY.x, gridParams.topLeftXY.y, gridParams.cellSizeCanvas, gridParams.cols, SSTGridColors);
            ctx.drawImage(mapLayer.cvs, 0, 0);
            mapLayer.ctx.globalCompositeOperation = "source-over";
        }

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

        function drawTestStormTrack(testStorm: EntityID, world: World){
            const record = world.getEntityRecordById(testStorm);
            if(record){
                const pathRecord = (()=>{
                    let r: {latitude: number, longitude: number}[] = [];
                    for(let [tick, rec] of Object.entries(record.attributeRecord))
                        r.push({latitude: rec.latitude, longitude: rec.longitude});
                    return r;
                })();
                const trackPathsOnCanvas = viewer.mapToCanvasPath(pathRecord, 1.5);
                for(let trackPath of trackPathsOnCanvas){
                    const trackToDraw = trackPath.map((v, j)=>{
                        // const symbol = getSymbol(record.attributeRecord[j].wind);
                        const symbol = 'S'; // temp
                        const color = colorScale[symbol];
                        return {x: v.x, y: v.y, color};
                    });
                    drawTrack(ctx, trackToDraw, iconSize());
                }
            }
        }

        if(selectedStorm !== undefined)
            drawTestStormTrack(selectedStorm, world);
        else{
            for(let e of world.entities('test-storm')){
                drawTestStormTrack(e.id, world);
            }
        }

        for(let entity of world.entities()){
            const attributes = entity.attributes;
            const coords = viewer.mapToCanvasCoordinates(attributes.latitude, attributes.longitude, 1.5);
            const synopticWind = world.fetchEntityAttributeRecordById(entity.id, world.tick)?.wind ?? attributes.wind;
            const symbol = getSymbol(synopticWind);
            const color = colorScale[symbol];
            const desLabel = (()=>{
                const nameAnnotation = world.getEntityRecordById(entity.id)?.fetchAnnotationValue('name', world.tick);
                const numAnnotation = world.getEntityRecordById(entity.id)?.fetchAnnotationValue('numeral', world.tick);
                if(nameAnnotation !== null && nameAnnotation !== undefined)
                    return nameAnnotation.toString();
                else if(numAnnotation !== null && numAnnotation !== undefined)
                    return numAnnotation.toString();
                else
                    return `Entity_${zeroPad(entity.id, 3)}`;
            })();
            for(let c of coords){
                drawStormIcon(ctx, c.x, c.y, iconSize(), {
                    shem: Boolean(attributes.sh),
                    rotation: anchorStormIconRotation(entity.id, iconRotationRate(attributes.wind), time),
                    arms: (synopticWind < 35) ? 0 : 2,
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
            let elapsedTicksSinceLastUpdate = Math.floor((time - lastUpdate) / tickDelay());
            lastUpdate += elapsedTicksSinceLastUpdate * tickDelay();
            advanceWorldAndFollow(world, elapsedTicksSinceLastUpdate);
        }
        clock.innerText = tickToFormattedDate(viewTick, TEST_START_YEAR) + (
            !running ? ' [Paused]' :
            speedSetting !== 0 ? ` [${
                speedSetting === 1 ? 'Double' :
                speedSetting > 1 ? Math.pow(2, speedSetting) + 'x' :
                speedSetting === -1 ? 'Half' :
                '1/' + Math.pow(2, -speedSetting)
            } Speed]` :
            ''
        );
        pruneStormIconAnchors();
    }else{
        drawStormIcon(ctx, canvas.width/2, canvas.height/2, 300, {
            rotation: 2 * Math.PI * time / 2500,
            fill: '#00F'
        });
    }
});

canvas.handleClick((x, y)=>{
    if(world){
        if(stormToSpawn){
            let LatLong = viewer.canvasToMapCoordinate(x, y);
            stormToSpawn.latitude = LatLong.latitude;
            stormToSpawn.longitude = LatLong.longitude;
            // stormToSpawn.sh = LatLong.latitude < 0;
            // stormToSpawn.wind = 25 + Math.random() * 15;
            // simulationState_test.push(stormToSpawn);
            const spawnId = world.userSpawn(stormToSpawn.latitude, stormToSpawn.longitude);
            const spawnedEntity = world.getEntityById(spawnId);
            if(spawnedEntity)
                anchorStormIconRotation(spawnId, iconRotationRate(spawnedEntity.attributes.wind), performance.now(), anchorStormIconRotation("spawn", iconRotationRate(stormToSpawn.wind), performance.now()));
            stormToSpawn = undefined;
            spawnModeButton.innerText = 'Spawn';
        }else{
            let stormIconClicked = false;
            for(let storm of world.entities('test-storm', true)){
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
            if(!stormIconClicked && selectedStorm !== undefined)
                selectedStorm = undefined;
        }
    }
});

canvas.handleDrag((dx, dy, end)=>{
    if(world)
        viewer.panXY(dx, dy);
});

canvas.handleScroll((amt, x, y)=>{
    if(world)
        viewer.changeZoom(-amt, x, y);
});

canvas.handlePinch((ratio)=>{
    if(world)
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
        stepButton.disabled = false;
    }else{
        lastUpdate = performance.now();
        running = true;
        runPauseButton.innerText = 'Pause';
        stepButton.disabled = true;
    }
}

const antiPanel = <HTMLDivElement>document.querySelector('.anti-panel');

function toggleMapLayer(){
    if(mapLayerEnabled){
        mapLayerEnabled = false;
        toggleMapLayerButton.innerText = "Enable Map Layer";
        if(antiPanel.classList.contains("darkened-text"))
            antiPanel.classList.remove("darkened-text");
    }else{
        mapLayerEnabled = true;
        toggleMapLayerButton.innerText = "Disable Map Layer";
        if(!antiPanel.classList.contains("darkened-text"))
            antiPanel.classList.add("darkened-text");
    }
}

const runPauseButton = <HTMLButtonElement>document.querySelector('#run-pause-button');

runPauseButton.addEventListener('mouseup', e=>{
    togglePause();
});

const stepButton = <HTMLButtonElement>document.querySelector('#step-button');

stepButton.addEventListener('mouseup', e=>{
    if(world && !running)
        advanceWorldAndFollow(world);
});

const increaseSpeedButton = <HTMLButtonElement>document.querySelector('#increase-speed');
const decreaseSpeedButton = <HTMLButtonElement>document.querySelector('#decrease-speed');

increaseSpeedButton.addEventListener('mouseup', e=>{
    speedSetting = Math.min(speedSetting + 1, 5);
});

decreaseSpeedButton.addEventListener('mouseup', e=>{
    speedSetting = Math.max(speedSetting - 1, -5);
});

const toggleMapLayerButton = <HTMLButtonElement>document.querySelector('#map-layer-button');

toggleMapLayerButton.addEventListener('mouseup', e=>{
    toggleMapLayer();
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
    }else if(e.code === "KeyA" && world && !running){
        advanceWorldAndFollow(world);
    }else if(e.code === "KeyE"){
        toggleMapLayer();
    }else if(e.code === "BracketLeft"){
        speedSetting = Math.max(speedSetting - 1, -5);
    }else if(e.code === "BracketRight"){
        speedSetting = Math.min(speedSetting + 1, 5);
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
    if(world)
        world.debugMassSpawn();
});
