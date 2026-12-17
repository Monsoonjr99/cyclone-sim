import { WorldState, EntityState, EntityID, EntityAttributeCollection, generateEntityId } from './worldstate';
import { FakeWorldDef, fakeNameListFetch } from './worlddef';
import { WorldStateRecord, EntityRecord, EntityAnnotation, EntityRecordConstructorData } from './record';
import { fakeEvolveTransform, fakeLandDataExtractor } from './transform';
import { RAD_TO_DEG, Mut } from '../util';

// Logic for a *worldstep*; that is, advancing the simulation by
// one tick.
// A worldstep contains three *phases*: *evolve*, *spawn/kill*,
// and *record*.
//
// Evolve: For every entity that has one, run its evolve transform
// with the previous state's attributes as input to produce the
// attribute values for the next state.
//
// Spawn/kill: Evaluate all spawn rules, which may be attached
// to existing entities or apply in general, and death rules for
// every entity that has one. If a spawn rule's conditions are met,
// spawn a new entity and run its spawn initialization transform to
// set starting values for its attributes. If a death rule's
// conditions are met, remove the entity from the next world state.
//
// Record: For every entity that has recordable attributes or
// annotation rules, update the entity's record with new data from
// the next state. Attributes and some annotations are only recorded
// on the *synoptic* tick interval determined by the simulation
// definition. If an annotation rule's conditions are met, attach
// a new annotation of a given type to the entity's record. The
// annotation's value may be that of an attribute, the numerical
// result of a transform, or a defined or fetched string.
//
// These phases are executed in order, with each phase only having
// access to data from the previous worldstate and earlier phases
// of the current worldstep.

// -- Worldstep Logic -- //

export function doWorldstep(prevState: WorldState, prevRecord: WorldStateRecord, worldDef: FakeWorldDef): {state: WorldState, record: WorldStateRecord}{
    // run the three phases of a worldstep in order, feeding the output of the previous to the next
    const evolveOut = doEvolve(prevState, worldDef);
    const spawnKillOut = doSpawnKill(prevState, evolveOut, worldDef);
    const recordOut = doRecord(prevState, prevRecord, evolveOut, spawnKillOut, worldDef);

    let entityStatesFiltered: EntityState[] = [];
    for(let e of evolveOut.arr){
        if(!spawnKillOut.kill[e.id])
            entityStatesFiltered.push(e);
    }
    let entityStatesFinal: EntityState[] = [...entityStatesFiltered, ...spawnKillOut.spawn];

    // build resultant state and record
    return {
        state: new WorldState(prevState.tick + 1, entityStatesFinal),
        record: recordOut
    };
}

type EvolveOut = {
    arr: EntityState[],
    idMap: {[key: EntityID]: EntityState}
};

type SpawnKillOut = {
    spawn: EntityState[],
    kill: {[key: EntityID]: boolean}
};

function doEvolve(prevState: WorldState, worldDef: FakeWorldDef): EvolveOut{
    let outArr: EvolveOut["arr"] = [];
    let outIdMap: EvolveOut["idMap"] = {};
    for(let e of prevState.entities){
        const nextAttrs = fakeEvolveTransform(worldDef, e.attributes);
        const nextEntity = new EntityState(e.id, e.type, nextAttrs);
        outArr.push(nextEntity);
        outIdMap[nextEntity.id] = nextEntity;
    }
    return {
        arr: outArr,
        idMap: outIdMap
    };
}

function doSpawnKill(prevState: WorldState, evolveOut: EvolveOut, worldDef: FakeWorldDef): SpawnKillOut{
    function fakeSpawnRule(){
        if(Math.random() < 0.01){
            const ID = generateEntityId();

            let sanity = 10000;
            let lat: number;
            let long: number;
            do{
                lat = Math.asin(Math.random() * 2 - 1) * RAD_TO_DEG;
                long = Math.random() * 360 - 180;
                sanity--;
            }while(fakeLandDataExtractor(worldDef, lat, long) > 0 && sanity > 0);
            const dir = Math.random() * 2 * Math.PI;
            const attrs: EntityAttributeCollection = {
                latitude: lat,
                longitude: long,
                sh: Number(lat < 0),
                wind: 25 + Math.random() * 15,
                motionX: 12 * Math.cos(dir),
                motionY: 12 * Math.sin(dir),
                numeral: ID
            };
            return new EntityState(ID, "test-storm", attrs);
        }else
            return false;
    }

    function fakeKillRule(entity: EntityState){
        if(entity.attributes.wind <= 8.75)
            return true;

        return false;
    }

    const spawn: SpawnKillOut["spawn"] = [];
    const spawnAttempt = fakeSpawnRule();
    if(spawnAttempt)
        spawn.push(spawnAttempt);

    const kill: SpawnKillOut["kill"] = {};
    for(let e of evolveOut.arr)
        kill[e.id] = fakeKillRule(e);

    return {
        spawn,
        kill
    };
}

function doRecord(prevState: WorldState, prevRecord: WorldStateRecord, evolveOut: EvolveOut, spawnKillOut: SpawnKillOut, worldDef: FakeWorldDef){
    const fakeRecordableAttrDef = ['latitude', 'longitude', 'wind'];
    function fakeNameAnnotationRule(nextEntState: EntityState, tick: number, prevEntRec?: EntityRecord){
        let existingName: string | false = false;
        if(prevEntRec){
            for(let a of prevEntRec.annotations.toReversed()){
                if(a.annotationType === 'name'){
                    existingName = a.value.toString();
                    break;
                }
            }
        }

        let nameToAdd: string | false = false;
        if(!existingName && nextEntState.attributes.wind >= 35)
            nameToAdd = fakeNameListFetch();
        if(nextEntState.attributes.wind >= 1025 && existingName !== "Collin")
            nameToAdd = "Collin";
        if(nameToAdd)
            return new EntityAnnotation('name', tick, nameToAdd);

        return false;
    }

    const nextEntityRecordsById: {[key: EntityID]: EntityRecord} = Object.assign({}, prevRecord.entityRecordsById);

    const nextTick = prevState.tick + 1;
    const isSynoptic = nextTick % worldDef.ticksPerSynopticPoint === 0;
    for(let e of [...evolveOut.arr, ...spawnKillOut.spawn]){
        const dead = spawnKillOut.kill[e.id];
        const prevEntRec: EntityRecord | undefined = prevRecord.entityRecordsById[e.id];
        const nameAnnotation = dead ? false : fakeNameAnnotationRule(e, nextTick, prevEntRec);
        if(isSynoptic || nameAnnotation || dead || !prevEntRec){
            const nextEntRecData: EntityRecordConstructorData = prevEntRec ? {
                appendTo: prevEntRec
            } : {
                appendTo: undefined,
                id: e.id,
                type: e.type,
                fromTick: nextTick,
                spawnTick: nextTick
            };
            if(isSynoptic && !dead){
                const attrData: Mut<EntityAttributeCollection> = {};
                for(let a of fakeRecordableAttrDef)
                    attrData[a] = e.attributes[a];
                nextEntRecData.attributeData = [attrData];
            }
            if(nameAnnotation)
                nextEntRecData.annotations = [nameAnnotation];
            if(dead)
                nextEntRecData.deathTick = nextTick;

            nextEntityRecordsById[e.id] = new EntityRecord(nextEntRecData);
        }
    }

    return new WorldStateRecord(prevRecord.fromTick, nextTick, [...Object.values(nextEntityRecordsById)]);
}
