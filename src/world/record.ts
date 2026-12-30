import { EntityID, EntityAttributeCollection } from './worldstate';
import { Mut } from '../util';

// Additional data applied to an entity when recording history.
// This may include designations, sparse recording of otherwise
// non-recordable attributes, and other general summary data
// for an entity.
// Annotation types are defined per entity specification.
export class EntityAnnotation{
    // immutable
    readonly annotationType: string;
    readonly effectiveTick: number;
    readonly value: number | string;

    constructor(type: string, tick: number, value: number | string){
        this.annotationType = type;
        this.effectiveTick = tick;
        this.value = value;
    }
}

type EntityAttributeRecord = {readonly [tick: number]: EntityAttributeCollection};

interface EntityRecordInitData{
    appendTo: undefined;
    id: EntityID;
    type: string;
    fromTick: number;
    untilTick?: number;
    spawnTick: number;
    deathTick?: number;
    attributeData?: EntityAttributeRecord;
    annotations?: EntityAnnotation[];
};

interface EntityRecordAppendData{
    appendTo: EntityRecord;
    untilTick?: number;
    deathTick?: number;
    attributeData?: EntityAttributeRecord;
    annotations?: EntityAnnotation[];
};

export type EntityRecordConstructorData = EntityRecordInitData | EntityRecordAppendData;

// An immutable collection of entity data as recorded over some period of
// time, including annotations and recordable attributes. This does
// not necessarily represent the full lifespan of an entity, nor does it
// contain any record for attributes marked non-recordable.
// Attributes may be considered non-recordable if they are only
// necessary for calculating the next state and need not be recorded.
// Any attribute collection being appended to the record should first be filtered
// to contain only recordable and no non-recordable attributes.
// All temporal chunks with boundaries overlapping the span between spawnTick
// and deathTick should contain a record for the given entity, sharing the same
// ID, type, spawnTick, deathTick, and annotations.
export class EntityRecord{
    readonly id: EntityID;
    readonly type: string;
    readonly spawnTick: number;
    readonly deathTick: number | false;
    readonly fromTick: number;
    readonly untilTick: number;
    readonly attributeRecord: EntityAttributeRecord;
    readonly annotations: readonly EntityAnnotation[];

    #annotationFetchCache: {[type: string]: {[tick: number]: string | number | null}};
    #attributeNonSynopticCache: {synopticInterval: number, values: {[t: number]: boolean}};

    constructor(data: EntityRecordConstructorData){
        if(data.appendTo){
            this.id = data.appendTo.id;
            this.type = data.appendTo.type;
            this.fromTick = data.appendTo.fromTick;
            this.untilTick = data.untilTick !== undefined ? data.untilTick : data.appendTo.untilTick;
            this.spawnTick = data.appendTo.spawnTick;
            this.deathTick = (data.deathTick !== undefined && data.appendTo.deathTick === false) ? data.deathTick : data.appendTo.deathTick;
            let attrRecord: Mut<EntityAttributeRecord> = Object.assign({}, data.appendTo.attributeRecord);
            if(data.attributeData)
                Object.assign(attrRecord, data.attributeData);
            this.attributeRecord = attrRecord;
            this.annotations = data.annotations ? [...data.appendTo.annotations, ...data.annotations] : [...data.appendTo.annotations];
        }else{
            this.id = data.id;
            this.type = data.type;
            this.fromTick = data.fromTick;
            this.untilTick = data.untilTick !== undefined ? data.untilTick : this.fromTick;
            this.spawnTick = data.spawnTick;
            this.deathTick = data.deathTick !== undefined ? data.deathTick : false;
            let attrRecord: Mut<EntityAttributeRecord> = {};
            if(data.attributeData)
                Object.assign(attrRecord, data.attributeData);
            this.attributeRecord = attrRecord;
            this.annotations = data.annotations ? [...data.annotations] : [];
        }
        this.#annotationFetchCache = {};
        this.#attributeNonSynopticCache = {synopticInterval: 0, values: {}};
    }

    tickInRange(tick: number, synopticInterval: number){
        return tick >= Math.ceil(this.fromTick / synopticInterval) * synopticInterval && tick < (Math.floor(this.untilTick / synopticInterval) + 1) * synopticInterval;
    }

    fetchAttributeRecord(tick: number, synopticInterval: number): EntityAttributeCollection | undefined{
        // loop once on first fetch and cache synoptic intervals containing non-synoptic records to avoid unnecessary further looping
        if(synopticInterval !== this.#attributeNonSynopticCache.synopticInterval){
            this.#attributeNonSynopticCache = {synopticInterval, values: {}};
            for(let t of Object.keys(this.attributeRecord)){
                if(Number(t) % synopticInterval !== 0)
                    this.#attributeNonSynopticCache.values[Math.floor(Number(t) / synopticInterval) * synopticInterval] = true;
            }
        }

        const lastSynopticTick = Math.floor(tick / synopticInterval) * synopticInterval;
        if(this.#attributeNonSynopticCache.values[lastSynopticTick]){
            for(let i = tick; i >= lastSynopticTick; i--){
                if(this.attributeRecord[i] !== undefined)
                    return this.attributeRecord[i];
            }
            return undefined;
        }else
            return this.attributeRecord[lastSynopticTick];
    }

    kill(deathTick: number){
        return new EntityRecord({appendTo: this, deathTick});
    }

    // maybe better-placed elsewhere
    fetchAnnotationValue(type: string, tick: number){
        const cache = this.#annotationFetchCache;
        const cachePerType = cache[type] || (cache[type] = {});
        if(cachePerType[tick] !== undefined)
            return cachePerType[tick];

        let found: string | number | null = null;
        for(let a of this.annotations.toReversed()){
            if(a.annotationType === type && a.effectiveTick <= tick){
                found = a.value;
                break;
            }
        }
        cachePerType[tick] = found;
        return found;
    }
}

type IdToEntityRecordMap = {readonly [key: EntityID]: EntityRecord};

// Record of all entity data of a world over some period
// of time (i.e. simulation history).
// Principal component of a temporal chunk, though also
// present in model runs.
export class WorldStateRecord{
    // immutable
    readonly fromTick: number;
    readonly untilTick: number;
    readonly entityRecords: readonly EntityRecord[];
    readonly entityRecordsById: IdToEntityRecordMap;

    constructor(fromTick: number, untilTick: number, entityRecords: EntityRecord[]){
        this.fromTick = fromTick;
        this.untilTick = untilTick;
        this.entityRecords = [...entityRecords];
        let idMap: Mut<IdToEntityRecordMap> = {};
        for(let e of this.entityRecords)
            idMap[e.id] = e;
        this.entityRecordsById = idMap;
    }
}
