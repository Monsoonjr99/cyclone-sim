import { WorldState, EntityState, EntityID, EntityAttributeCollection, generateEntityId } from './worldstate';
import { FakeWorldDef, fakeNameListFetch, fakeNumeralFetch } from './worlddef';
import { WorldStateRecord, EntityRecord, EntityAnnotation, EntityRecordConstructorData } from './record';
import { fakeEvolveTransform, fakeLandDataExtractor, fakeSSTField } from './transform';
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


// -- Evolve Phase -- //

function doEvolve(prevState: WorldState, worldDef: FakeWorldDef): EvolveOut{
    let outArr: EvolveOut["arr"] = [];
    let outIdMap: EvolveOut["idMap"] = {};
    for(let e of prevState.entities){
        const nextAttrs = fakeEvolveTransform(worldDef, prevState.tick, e.attributes);
        const nextEntity = new EntityState(e.id, e.type, nextAttrs);
        outArr.push(nextEntity);
        outIdMap[nextEntity.id] = nextEntity;
    }
    return {
        arr: outArr,
        idMap: outIdMap
    };
}


// -- Spawn/Kill Phase -- //

function doSpawnKill(prevState: WorldState, evolveOut: EvolveOut, worldDef: FakeWorldDef): SpawnKillOut{
    const spawn: SpawnKillOut["spawn"] = [];
    const spawnAttempt = fakeSpawnRule(worldDef, prevState.tick);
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

function fakeSpawnRule_Generic(latitude: number, longitude: number){
    const ID = generateEntityId();
    const dir = Math.random() * 2 * Math.PI;
    const attrs: EntityAttributeCollection = {
        latitude: latitude,
        longitude: longitude,
        sh: Number(latitude < 0),
        wind: 25 + Math.random() * 15,
        motionX: 12 * Math.cos(dir),
        motionY: 12 * Math.sin(dir),
        numeral: ID
    };
    return new EntityState(ID, "test-storm", attrs);
}

function fakeSpawnRule_RandomLocation(worldDef: FakeWorldDef, tick: number, hem?: number){
    let sanity = 10000;
    let lat: number;
    let long: number;
    do{
        if(hem === 0)
            lat = Math.asin(Math.random()) * RAD_TO_DEG;
        else if(hem === 1)
            lat = Math.asin(-Math.random()) * RAD_TO_DEG;
        else
            lat = Math.asin(Math.random() * 2 - 1) * RAD_TO_DEG;
        long = Math.random() * 360 - 180;
        sanity--;
    }while((fakeLandDataExtractor(worldDef, lat, long) > 0 || fakeSSTField(worldDef, lat, long, tick) < 20) && sanity > 0);
    return fakeSpawnRule_Generic(lat, long);
}

function fakeSpawnRule(worldDef: FakeWorldDef, tick: number){
    const hemisphereBias = -Math.cos(2 * Math.PI * tick / (24 * 365.25) - Math.PI / 3);
    if(Math.random() < 0.009 + (hemisphereBias + 1) / 2 * 0.004){
        if(Math.random() < 0.5 - hemisphereBias * 0.46)
            return fakeSpawnRule_RandomLocation(worldDef, tick, 1);
        return fakeSpawnRule_RandomLocation(worldDef, tick, 0);
    }else
        return false;
}

function fakeKillRule(entity: EntityState){
    if(entity.attributes.wind <= 8.75)
        return true;

    return false;
}


// -- Record Phase -- //

function doRecord(prevState: WorldState, prevRecord: WorldStateRecord, evolveOut: EvolveOut, spawnKillOut: SpawnKillOut, worldDef: FakeWorldDef){

    const nextEntityRecordsById: {[key: EntityID]: EntityRecord} = Object.assign({}, prevRecord.entityRecordsById);

    const nextTick = prevState.tick + 1;
    const isSynoptic = nextTick % worldDef.ticksPerSynopticPoint === 0;
    for(let e of [...evolveOut.arr, ...spawnKillOut.spawn]){
        const dead = spawnKillOut.kill[e.id];
        const prevEntRec: EntityRecord | undefined = prevRecord.entityRecordsById[e.id];
        nextEntityRecordsById[e.id] = doRecordSingleEntity(e, dead, nextTick, isSynoptic, prevEntRec);
    }

    return new WorldStateRecord(prevRecord.fromTick, nextTick, [...Object.values(nextEntityRecordsById)]);
}

const fakeRecordableAttrDef = ['latitude', 'longitude', 'wind'];

function doRecordSingleEntity(nextEntityState: EntityState, dead: boolean, tick: number, isSynoptic: boolean, prevEntityRecord?: EntityRecord): EntityRecord{
    const annotationsToAdd = isSynoptic ? (dead ? false : fakeNameAnnotationRule(nextEntityState, tick, prevEntityRecord)) : false;
    if(isSynoptic || annotationsToAdd || dead || !prevEntityRecord){
        const nextEntRecData: EntityRecordConstructorData = prevEntityRecord ? {
            appendTo: prevEntityRecord
        } : {
            appendTo: undefined,
            id: nextEntityState.id,
            type: nextEntityState.type,
            fromTick: tick,
            spawnTick: tick
        };
        if(isSynoptic && !dead){
            const attrData: Mut<EntityAttributeCollection> = {};
            for(let a of fakeRecordableAttrDef)
                attrData[a] = nextEntityState.attributes[a];
            nextEntRecData.attributeData = [attrData];
        }
        if(annotationsToAdd)
            nextEntRecData.annotations = [...annotationsToAdd];
        if(dead)
            nextEntRecData.deathTick = tick;

        nextEntRecData.untilTick = tick;

        return new EntityRecord(nextEntRecData);
    }

    return prevEntityRecord;
}

function fakeNameAnnotationRule(nextEntState: EntityState, tick: number, prevEntRec?: EntityRecord){
    const annotationsToAdd: EntityAnnotation[] = [];

    let existingNumeral = false;
    let existingName: string | false = false;
    if(prevEntRec){
        const fetched = prevEntRec.fetchAnnotationValue('name', tick);
        if(fetched !== null)
            existingName = fetched.toString();

        const fetchedNum = prevEntRec.fetchAnnotationValue('numeral', tick);
        if(fetchedNum !== null)
            existingNumeral = true;
    }

    const hem = nextEntState.attributes.latitude < 0;

    if(!existingNumeral){
        const numeralToAdd = fakeNumeralFetch(hem);
        annotationsToAdd.push(new EntityAnnotation('numeral', tick, numeralToAdd));
    }

    let nameToAdd: string | false = false;
    if(!existingName && nextEntState.attributes.wind >= 35)
        nameToAdd = fakeNameListFetch(hem);
    if(nextEntState.attributes.wind >= 1025 && existingName !== "Collin")
        nameToAdd = "Collin";
    if(nameToAdd)
        annotationsToAdd.push(new EntityAnnotation('name', tick, nameToAdd));

    if(annotationsToAdd.length < 1)
        return false;

    return annotationsToAdd;
}


// extraneous user spawn functionality - not part of the worldstep per se
export function arbitraryUserSpawn(worldState: WorldState, record: WorldStateRecord, worldDef: FakeWorldDef, coords?: {latitude: number, longitude: number}): {state: WorldState, record: WorldStateRecord, spawnedEntityId: EntityID}{
    let spawnedSystem: EntityState;
    if(coords)
        spawnedSystem = fakeSpawnRule_Generic(coords.latitude, coords.longitude);
    else
        spawnedSystem = fakeSpawnRule_RandomLocation(worldDef, worldState.tick);

    const spawnedSystemRecord = doRecordSingleEntity(spawnedSystem, false, worldState.tick, worldState.tick % worldDef.ticksPerSynopticPoint === 0);
    const modifiedWorldState = new WorldState(worldState.tick, [...worldState.entities, spawnedSystem]);
    const modifiedWorldStateRecord = new WorldStateRecord(record.fromTick, worldState.tick, [...record.entityRecords, spawnedSystemRecord]);

    return {state: modifiedWorldState, record: modifiedWorldStateRecord, spawnedEntityId: spawnedSystem.id};
}

// similar to previous but for modifying an entity's attributes (i.e. for nuke command)
export function arbitraryUserEntityMod(worldState: WorldState, record: WorldStateRecord, worldDef: FakeWorldDef, entityId: EntityID, modifiedAttrs: EntityAttributeCollection): {state: WorldState, record: WorldStateRecord}{
    const oldEntity = worldState.entitiesById[entityId];
    const oldEntityRecord = record.entityRecordsById[entityId];
    const mutEntityById: Mut<typeof worldState.entitiesById> = Object.assign({}, worldState.entitiesById);
    const mutEntityRecById: Mut<typeof record.entityRecordsById> = Object.assign({}, record.entityRecordsById);
    if(oldEntity === undefined)
        return {state: worldState, record};

    const modifiedEntity = new EntityState(entityId, oldEntity.type, modifiedAttrs);
    const modifiedSystemRecord = doRecordSingleEntity(modifiedEntity, false, worldState.tick, worldState.tick % worldDef.ticksPerSynopticPoint === 0, oldEntityRecord);
    mutEntityById[entityId] = modifiedEntity;
    mutEntityRecById[entityId] = modifiedSystemRecord;
    const modifiedWorldState = new WorldState(worldState.tick, [...Object.values(mutEntityById)]);
    const modifiedWorldStateRecord = new WorldStateRecord(record.fromTick, worldState.tick, [...Object.values(mutEntityRecById)]);

    return {state: modifiedWorldState, record: modifiedWorldStateRecord};
}
