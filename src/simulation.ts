const SYNOPTIC_POINT_HOURS = 6;

// use sequential numerical entity IDs for now
// may replace with UUID generator
type EntityID = number;
// let entityIdCounter: EntityID = 0;

type PhysicalAttributeVector = number[];

// An immutable collection of physical attribute data for an entity,
// representing its state at a single tick.
// A physical attribute is a numerical value belonging to an entity to be
// updated by the simulation step every tick. (e.g. coordinates, pressure,
// etc. for storms; readiness, damage, etc. for cities)
class EntityPhysicalState{
    readonly entity: EntityID;
    readonly attributeVector: PhysicalAttributeVector;
    readonly internal: boolean;

    constructor(forEntity: EntityID, data: PhysicalAttributeVector, internal?: boolean){
        this.entity = forEntity;
        this.attributeVector = [...data];
        this.internal = internal || false;

        // immutable
        Object.freeze(this.attributeVector);
        Object.freeze(this);
    }
}

// An immutable collection of all physical attributes in the world,
// representing much of the simulation state at the current tick.
class WorldPhysicalState{
    readonly tick: number;
    readonly contents: EntityPhysicalState[];

    constructor(tick: number, contents: EntityPhysicalState[]){
        this.tick = tick;
        this.contents = [...contents];

        // immutable
        Object.freeze(this.contents);
        Object.freeze(this);
    }
}

// An immutable collection of external physical attributes belonging to an
// entity as recorded over some period of time. This does not necessarily
// represent the full lifespan of an entity, nor does it contain any record
// for physical attributes marked internal.
class EntityPhysicalRecord{
    readonly fromTick: number;
    readonly entity: EntityID;
    readonly matrix: PhysicalAttributeVector[];

    constructor(newDataPoint: EntityPhysicalState, fromTick: number);
    constructor(newDataPoint: EntityPhysicalState, appendTo: EntityPhysicalRecord);
    constructor(newDataPoint: EntityPhysicalState, tickOrAppend: number | EntityPhysicalRecord){
        if(typeof tickOrAppend === 'object'){
            this.fromTick = tickOrAppend.fromTick;
            this.entity = tickOrAppend.entity;
            this.matrix = [...tickOrAppend.matrix, newDataPoint.attributeVector];
        }else{
            this.fromTick = tickOrAppend;
            this.entity = newDataPoint.entity;
            this.matrix = [newDataPoint.attributeVector];
        }

        // immutable
        Object.freeze(this.matrix);
        Object.freeze(this);
    }

    get untilTick(){
        return this.fromTick + (this.matrix.length - 1) * SYNOPTIC_POINT_HOURS;
    }

    tickInRange(tick: number){
        return tick >= this.fromTick && tick < this.untilTick + SYNOPTIC_POINT_HOURS;
    }

    fetch(tick: number){
        if(!this.tickInRange(tick))
            throw new Error("EntityPhysicalRecord.fetch -- query tick not in range");

        return this.matrix[Math.floor((tick - this.fromTick) / SYNOPTIC_POINT_HOURS)];
    }
}

// An immutable collection of all external physical attribute data for a
// world as recorded over some period of time.
class WorldPhysicalRecord{
    readonly fromTick: number;
    readonly untilTick: number;
    readonly record: EntityPhysicalRecord[];

    constructor(fromTick: number, record: EntityPhysicalRecord[]){
        this.fromTick = fromTick;
        this.record = [...record];
        this.untilTick = Math.max(...this.record.map(v=>v.untilTick));

        // immutable
        Object.freeze(this.record);
        Object.freeze(this);
    }
}
