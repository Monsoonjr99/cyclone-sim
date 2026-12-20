import { getMaps } from './loaddata';
import { FakeWorldDef } from './worlddef';
import { WorldState, EntityID as EntityID_, EntityState, EntityAttributeCollection } from './worldstate';
import { WorldStateRecord, EntityRecord } from './record';
import { doWorldstep, arbitraryUserSpawn, arbitraryUserEntityMod } from './worldstep';
import { zeroPad, Mut } from '../util';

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
                        const numeral = s.attributes.numeral;
                        if(
                           quoted ? (
                               (name !== undefined && name.toString() === seek) ||
                               (numeral !== undefined && zeroPad(numeral, 3) === seek)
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

                const numeral = target.attributes.numeral;
                const name = mainRecord.entityRecordsById[target.id]?.fetchAnnotationValue('name', this.tick);
                let mutAttrs: Mut<EntityAttributeCollection> = Object.assign(Object.create(null), target.attributes);
                mutAttrs.mountainShredded = 0;
                mutAttrs.wind += nukeAmt;
                ({state: worldState, record: mainRecord} = arbitraryUserEntityMod(worldState, mainRecord, worldDef, target.id, mutAttrs));
                return {numeral, name};
            }else
                return null;
        },
    };

    world = world_;

    return world_;
}


