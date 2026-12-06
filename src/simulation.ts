const SYNOPTIC_POINT_HOURS = 6;

// use sequential numerical entity IDs for now
// may replace with UUID generator
type EntityID = number;
// let entityIdCounter: EntityID = 0;

type PhysicalAttributeVector = number[];
type EntityPhysicalAttributeMap = {[key: EntityID]: PhysicalAttributeVector};

// An immutable collection of all physical attributes in the world,
// mapped per entity, representing much of the simulation state at
// the current tick.
// A physical attribute is a numerical value belonging to an entity to be
// updated by the simulation step every tick. (e.g. coordinates, pressure,
// etc. for storms; readiness, damage, etc. for cities)
// At runtime, physical attributes exist in a numerically-indexed vector;
// proper string IDs for attributes are enumerated at load time of the
// JSON-based simulation definition.
class WorldPhysicalState{
    readonly tick: number;
    readonly attributeVectorsByEntity: EntityPhysicalAttributeMap;

    constructor(tick: number, vectorMap: EntityPhysicalAttributeMap){
        this.tick = tick;
        this.attributeVectorsByEntity = Object.assign({}, vectorMap);

        // immutable
        for(let [, v] of this.listAttributeVectors())
            Object.freeze(v);
        Object.freeze(this.attributeVectorsByEntity);
        Object.freeze(this);
    }

    listAttributeVectors(){
        return Object.entries(this.attributeVectorsByEntity);
    }
}

// An immutable collection of recordable physical attributes belonging to an
// entity as recorded over some period of time. This does not necessarily
// represent the full lifespan of an entity, nor does it contain any record
// for physical attributes marked non-recordable.
// Physical attributes may be considered non-recordable if they are only
// necessary for calculating the next state and need not be recorded.
// Any attribute vector being appended to the record should first be sliced at
// the index where non-recordable attributes end and recordable attributes begin.
class EntityPhysicalRecord{
    readonly fromTick: number;
    readonly entity: EntityID;
    readonly record: PhysicalAttributeVector[];

    constructor(newDataPoint: PhysicalAttributeVector, forEntity: EntityID, fromTick: number);
    constructor(newDataPoint: PhysicalAttributeVector, appendTo: EntityPhysicalRecord);
    constructor(newDataPoint: PhysicalAttributeVector, IdOrAppend: EntityID | EntityPhysicalRecord, fromTick?: number){
        if(typeof IdOrAppend === 'object'){
            this.fromTick = IdOrAppend.fromTick;
            this.entity = IdOrAppend.entity;
            this.record = [...IdOrAppend.record, newDataPoint];
        }else if(fromTick !== undefined){
            this.fromTick = fromTick;
            this.entity = IdOrAppend;
            this.record = [newDataPoint];
        }else
            throw new Error("EntityPhysicalRecord -- Invalid constructor arguments");

        // immutable
        for(let v of this.record)
            Object.freeze(v);
        Object.freeze(this.record);
        Object.freeze(this);
    }

    get untilTick(){
        return this.fromTick + (this.record.length - 1) * SYNOPTIC_POINT_HOURS;
    }

    tickInRange(tick: number){
        return tick >= this.fromTick && tick < this.untilTick + SYNOPTIC_POINT_HOURS;
    }

    fetch(tick: number){
        if(!this.tickInRange(tick))
            throw new Error("EntityPhysicalRecord.fetch -- query tick not in range");

        return this.record[Math.floor((tick - this.fromTick) / SYNOPTIC_POINT_HOURS)];
    }
}

type EntityPhysicalRecordMap = {[key: EntityID]: EntityPhysicalRecord};

// An immutable collection of all recordable physical attribute data for a
// world as recorded over some period of time.
class WorldPhysicalRecord{
    readonly fromTick: number;
    readonly untilTick: number;
    readonly records: EntityPhysicalRecordMap;

    constructor(fromTick: number, untilTick: number, records: EntityPhysicalRecordMap){
        this.fromTick = fromTick;
        this.untilTick = untilTick;
        this.records = Object.assign({}, records);

        // immutable
        Object.freeze(this.records);
        Object.freeze(this);
    }

    listRecords(){
        return Object.entries(this.records);
    }
}
