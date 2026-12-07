import { EntityID, AttributeVector } from './worldstate';

const SYNOPTIC_POINT_HOURS = 6;

// Additional data applied to an entity when recording history.
// This may include designations, classifications, basin-related
// stats, and references to other entities.
// Annotation types are defined per entity specification.
class EntityAnnotation{
    readonly annotationType: number;
    readonly effectiveTick: number;
    readonly value: number | string | EntityID;

    constructor(type: number, tick: number, value: number | string | EntityID){
        this.annotationType = type;
        this.effectiveTick = tick;
        this.value = value;

        // immutable
        Object.freeze(this);
    }
}

interface EntityRecordInitData{
    appendTo: undefined;
    id: EntityID;
    type: number;
    fromTick: number;
    untilTick?: number;
    spawnTick: number;
    deathTick?: number;
    attributeData?: AttributeVector[];
    annotations?: EntityAnnotation[];
};

interface EntityRecordAppendData{
    appendTo: EntityRecord;
    untilTick?: number;
    deathTick?: number;
    attributeData?: AttributeVector[];
    annotations?: EntityAnnotation[];
};

type EntityRecordConstructorData = EntityRecordInitData | EntityRecordAppendData;

// An immutable collection of entity data as recorded over some period of
// time, including annotations and recordable attributes. This does
// not necessarily represent the full lifespan of an entity, nor does it
// contain any record for attributes marked non-recordable.
// Attributes may be considered non-recordable if they are only
// necessary for calculating the next state and need not be recorded.
// Any attribute vector being appended to the record should first be sliced at
// the index where non-recordable attributes end and recordable attributes begin.
// All temporal chunks with boundaries overlapping the span between spawnTick
// and deathTick should contain a record for the given entity, sharing the same
// ID, type, spawnTick, and deathTick values, plus rollover of latest annotation
// per annotation type.
export class EntityRecord{
    readonly id: EntityID;
    readonly type: number;
    readonly spawnTick: number;
    readonly deathTick: number | false;
    readonly fromTick: number;
    readonly untilTick: number;
    readonly attributeRecord: AttributeVector[];
    readonly annotations: EntityAnnotation[];

    constructor(data: EntityRecordConstructorData){
        if(data.appendTo){
            this.id = data.appendTo.id;
            this.type = data.appendTo.type;
            this.fromTick = data.appendTo.fromTick;
            this.untilTick = data.untilTick !== undefined ? data.untilTick : data.appendTo.untilTick;
            this.spawnTick = data.appendTo.spawnTick;
            this.deathTick = (data.deathTick !== undefined && data.appendTo.deathTick === false) ? data.deathTick : data.appendTo.deathTick;
            this.attributeRecord = data.attributeData ? [...data.appendTo.attributeRecord, ...data.attributeData] : [...data.appendTo.attributeRecord];
            this.annotations = data.annotations ? [...data.appendTo.annotations, ...data.annotations] : [...data.appendTo.annotations];
        }else{
            this.id = data.id;
            this.type = data.type;
            this.fromTick = data.fromTick;
            this.untilTick = data.untilTick !== undefined ? data.untilTick : this.fromTick;
            this.spawnTick = data.spawnTick;
            this.deathTick = data.deathTick !== undefined ? data.deathTick : false;
            this.attributeRecord = data.attributeData ? [...data.attributeData] : [];
            this.annotations = data.annotations ? [...data.annotations] : [];
        }

        // immutable
        for(let v of this.attributeRecord)
            Object.freeze(v);
        Object.freeze(this.attributeRecord);
        Object.freeze(this.annotations);
        Object.freeze(this);
    }

    // get untilTick(){
    //     return this.fromTick + (this.record.length - 1) * SYNOPTIC_POINT_HOURS;
    // }

    tickInRange(tick: number){
        return tick >= this.fromTick && tick < this.untilTick + SYNOPTIC_POINT_HOURS;
    }

    fetchAttributeRecord(tick: number){
        if(!this.tickInRange(tick))
            throw new Error("EntityRecord.fetchAttributeRecord -- query tick not in range");

        return this.attributeRecord[Math.floor((tick - this.fromTick) / SYNOPTIC_POINT_HOURS)];
    }

    kill(deathTick: number){
        return new EntityRecord({appendTo: this, deathTick});
    }
}

type IdToEntityRecordMap = {[key: EntityID]: EntityRecord};

// Record of all entity data of a world over some period
// of time (i.e. simulation history).
// Principal component of a temporal chunk, though also
// present in model runs.
export class WorldStateRecord{
    readonly fromTick: number;
    readonly untilTick: number;
    readonly entityRecords: EntityRecord[];
    readonly entityRecordsById: IdToEntityRecordMap;

    constructor(fromTick: number, untilTick: number, entityRecords: EntityRecord[]){
        this.fromTick = fromTick;
        this.untilTick = untilTick;
        this.entityRecords = [...entityRecords];
        let idMap: IdToEntityRecordMap = {};
        for(let e of this.entityRecords)
            idMap[e.id] = e;
        this.entityRecordsById = idMap;

        // immutable
        Object.freeze(this.entityRecords);
        Object.freeze(this.entityRecordsById);
        Object.freeze(this);
    }
}
