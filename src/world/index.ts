import { getMaps } from './loaddata';
import { FakeWorldDef } from './worlddef';
import { WorldState, EntityID as EntityID_, EntityState, EntityAttributeCollection } from './worldstate';
import { WorldStateRecord, EntityRecord } from './record';
import { doWorldstep, arbitraryUserSpawn, arbitraryUserEntityMod } from './worldstep';
import { zeroPad, Mut } from '../util';
import { fakeSSTField } from './transform';
import { normalizeLongitude } from '../geocoordinate';

// Primary interface betweeen the world and main codebases,
// exposing a loader function that, once the world data has loaded,
// provides several methods to streamline queries and controls
// for the world.

export type EntityID = EntityID_;
export type World = Awaited<ReturnType<typeof loadWorld>>;

export let world: World | undefined = undefined;

export async function loadWorld(){
    const maps = await getMaps();
    if(maps.mapData === null)
        throw new Error("Map data failed to load");

    const worldDef: FakeWorldDef = {
        displayMap: maps.mapImage,
        mapData: maps.mapData,
        ticksPerSynopticPoint: 6
    };

    let worldState = new WorldState(0, []);
    let mainRecord = new WorldStateRecord(0, 0, []);

    // quickly hacked-together map layer mask
    const fakeMapLayerOceanMaskCanvas = document.createElement("canvas");
    fakeMapLayerOceanMaskCanvas.width = maps.mapData.width;
    fakeMapLayerOceanMaskCanvas.height = maps.mapData.height;
    const fakeMapLayerOceanMaskCtx = fakeMapLayerOceanMaskCanvas.getContext("2d");
    if(fakeMapLayerOceanMaskCtx){
        const ctx = fakeMapLayerOceanMaskCtx;
        const maskData = ctx.createImageData(maps.mapData);
        for(let i = 0; i < maskData.data.length; i += 4){
            const isOcean = maps.mapData.data[i + 1] < 255;
            maskData.data[i] = maskData.data[i+1] = maskData.data[i+2] = 255;
            maskData.data[i+3] = isOcean ? 255 : 0;
        }
        ctx.putImageData(maskData, 0, 0);
    }

    // some of the members here can be considered temporary for testing purposes, particularly while `main` is handling display representations which should ultimately be defined in `world`
    const world_ = {
        get displayMap(){
            return worldDef.displayMap;
        },

        get tick(){
            return worldState.tick;
        },

        advance(ticks: number = 1){
            for(let i = 0; i < ticks; i++){
                ({state: worldState, record: mainRecord} = doWorldstep(worldState, mainRecord, worldDef));
            }

            // delete dead storm records for now; plug memory leak
            let aliveStormRecords: EntityRecord[] = [];
            for(let rec of mainRecord.entityRecords){
                if(rec.deathTick === false)
                    aliveStormRecords.push(rec);
            }
            mainRecord = new WorldStateRecord(mainRecord.fromTick, mainRecord.untilTick, aliveStormRecords);

            return this;
        },

        *entities(type?: string, reverseOrder?: boolean){
            const arr = reverseOrder ? worldState.entities.toReversed() : worldState.entities;
            for(let e of arr){
                if(type === undefined || e.type === type)
                    yield e;
            }
        },

        getEntityById(id: EntityID): EntityState | undefined{
            return worldState.entitiesById[id];
        },

        getEntityRecordById(id: EntityID): EntityRecord | undefined{
            return mainRecord.entityRecordsById[id];
        },

        fetchEntityAttributeRecordById(id: EntityID, tick: number){
            return mainRecord.entityRecordsById[id]?.fetchAttributeRecord(tick, worldDef.ticksPerSynopticPoint);
        },

        userSpawn(latitude?: number, longitude?: number){
            let spawnedEntityId: EntityID;
            if(latitude !== undefined && longitude !== undefined)
                ({state: worldState, record: mainRecord, spawnedEntityId} = arbitraryUserSpawn(worldState, mainRecord, worldDef, {latitude, longitude}));
            else
                ({state: worldState, record: mainRecord, spawnedEntityId} = arbitraryUserSpawn(worldState, mainRecord, worldDef));

            return spawnedEntityId;
        },

        debugMassSpawn(){
            for(let i = 0; i < 5 && worldState.entities.length < 100; i++)
                ({state: worldState, record: mainRecord} = arbitraryUserSpawn(worldState, mainRecord, worldDef));
            return this;
        },

        debugNukeCommand(nukeAmt: number, quoted: boolean, seek?: string){
            if(worldState.entities.length > 0){
                let target: EntityState;
                if(seek !== undefined){
                    let found: EntityState | undefined;
                    for(let s of this.entities('test-storm')){
                        const name = this.getEntityRecordById(s.id)?.fetchAnnotationValue('name', this.tick) ?? undefined;
                        const numeral = this.getEntityRecordById(s.id)?.fetchAnnotationValue('numeral', this.tick) ?? undefined;
                        if(
                           quoted ? (
                               (name !== undefined && name.toString() === seek) ||
                               (numeral !== undefined && numeral.toString() === seek) ||
                               (`Entity_${zeroPad(s.id, 3)}` === seek)
                           ) :
                           (name !== undefined && name.toString().toLowerCase() === seek.toLowerCase())
                          )
                            found = s;
                    }
                    if(!found)
                        return null;

                    target = found;
                }else
                    target = worldState.entities[Math.floor(Math.random()*worldState.entities.length)];

                const numeral = mainRecord.entityRecordsById[target.id]?.fetchAnnotationValue('numeral', this.tick);
                const name = mainRecord.entityRecordsById[target.id]?.fetchAnnotationValue('name', this.tick);
                let mutAttrs: Mut<EntityAttributeCollection> = Object.assign(Object.create(null), target.attributes);
                mutAttrs.mountainShredded = 0;
                mutAttrs.wind += nukeAmt;
                ({state: worldState, record: mainRecord} = arbitraryUserEntityMod(worldState, mainRecord, worldDef, target.id, mutAttrs));
                return {id: target.id, name: name ?? numeral};
            }else
                return null;
        },

        fakeSSTMapLayerDisplay(latitude: number, longitude: number, viewTick: number){
            longitude = normalizeLongitude(longitude);
            const val = fakeSSTField(worldDef, latitude, longitude, viewTick);
            const colorControlPoints = [
                // [temp, red, green, blue]
                [0, 230, 230, 230],
                [10, 30, 30, 210],
                [20, 30, 210, 210],
                [26, 30, 210, 30],
                [26, 210, 210, 30],
                [29, 180, 20, 20],
                [31, 180, 20, 80],
                [31, 140, 20, 60],
            ];
            let r = colorControlPoints[colorControlPoints.length - 1][1];
            let g = colorControlPoints[colorControlPoints.length - 1][2];
            let b = colorControlPoints[colorControlPoints.length - 1][3];
            for(let i = 0; i < colorControlPoints.length; i++){
                const [t1, r1, g1, b1] = colorControlPoints[i];
                if(val < t1){
                    if(i === 0){
                        [r, g, b] = [r1, g1, b1];
                    }else{
                        const [t0, r0, g0, b0] = colorControlPoints[i-1];
                        r = r0 + ((val - t0) / (t1 - t0)) * (r1 - r0);
                        g = g0 + ((val - t0) / (t1 - t0)) * (g1 - g0);
                        b = b0 + ((val - t0) / (t1 - t0)) * (b1 - b0);
                    }
                    break;
                }
            }

            return `rgb(${r},${g},${b})`;
        },

        get mapLayerOceanMask(){
            return fakeMapLayerOceanMaskCanvas;
        },
    };

    world = world_;

    return world_;
}


