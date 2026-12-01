const SYNOPTIC_POINT_HOURS = 6;

// use sequential numerical entity IDs for now
// may replace with UUID generator
type EntityID = number;
let entityIdCounter: EntityID = 0;

type EntityVector = number[];

// An entity represents any physical component of a simulation with
// numerical values that are actively modified by each simulation step.
// Entities are implemented as immutable entity states within a raw
// simulation state, each with a unique ID for continuity and a type
// refering to an entity specification.
// Active storm systems' physical states are entities, though entities
// may also include more abstract features of the environment.
class EntityState{
    readonly id: EntityID;
    readonly type: number;
    readonly vector: EntityVector;

    constructor(type: number, data: EntityVector);
    constructor(prevState: EntityState, data: EntityVector);
    constructor(typeOrPrevState: number | EntityState, data: EntityVector){
        if(typeOrPrevState instanceof EntityState){
            this.id = typeOrPrevState.id;
            this.type = typeOrPrevState.type;
        }else{
            this.id = entityIdCounter++;
            this.type = typeOrPrevState;
        }
        this.vector = [...data];

        // immutable
        Object.freeze(this.vector);
        Object.freeze(this);
    }
}

// A raw simulation state represents an instantaneous physical state of the world,
// composed of entity states.
// This does not include any recorded/"tracked" information of entities.
class RawSimulationState{
    readonly tick: number;
    readonly entities: EntityState[];

    constructor(tick: number, entities: EntityState[]);
    constructor(prevState: RawSimulationState, entities: EntityState[]);
    constructor(tickOrPrevState: number | RawSimulationState, entities: EntityState[]){
        if(tickOrPrevState instanceof RawSimulationState)
            this.tick = tickOrPrevState.tick + 1;
        else
            this.tick = tickOrPrevState;
        this.entities = [...entities];

        // immutable
        Object.freeze(this.entities);
        Object.freeze(this);
    }
}

interface EntityRecord{
    fromTick: number;
    untilTick: number | false;
    id: EntityID;

    fetch: (tick: number) => EntityVector;
}

// A record of raw entity vector data over time for any recorded entity type.
// Does not include designations, classifications, etc. of tracked storms.
// Might not necessarily include *all* recorded data for an entity since spawn.
class EntityRecordData implements EntityRecord{
    readonly fromTick: number;
    readonly id: EntityID;
    readonly matrix: EntityVector[];

    constructor(prevState: EntityRecordData, newData: EntityState);
    constructor(fromTick: number, id: EntityID, matrix: EntityVector[]);
    constructor(prevStateOrTick: EntityRecordData | number, newDataOrId: EntityState | EntityID, matrix?: EntityVector[]){
        if(prevStateOrTick instanceof EntityRecordData && newDataOrId instanceof EntityState){
            this.fromTick = prevStateOrTick.fromTick;
            this.id = prevStateOrTick.id;
            this.matrix = [...prevStateOrTick.matrix, newDataOrId.vector];
        }else if(typeof prevStateOrTick === 'number' && typeof newDataOrId === 'number' && matrix !== undefined){
            this.fromTick = prevStateOrTick;
            this.id = newDataOrId;
            this.matrix = [...matrix];
        }else
            throw Error("EntityRecordData - Invalid constructor arguments");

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
        return this.matrix[Math.floor((tick - this.fromTick) / SYNOPTIC_POINT_HOURS)];
    }
}

// A simulation state including a record of entity data from recent simulation steps.
// This record is raw data for any recorded entity, not including classifications,
// designations, etc. of tracked storms.
// Does not necessarily include *all* data for an entity since its spawn.
class RecordedSimulationState{
    readonly fromTick: number;
    readonly rawState: RawSimulationState;
    readonly record: EntityRecordData[];

    constructor(fromTick: number, raw: RawSimulationState, record: EntityRecordData[]){
        this.fromTick = fromTick;
        this.rawState = raw;
        this.record = [...record];

        // immutable
        Object.freeze(this.record);
        Object.freeze(this);
    }

    get tick(){
        return this.rawState.tick;
    }
}

// Accessor for full entity record data that itself doesn't directly
// contain any vector data. This is mainly for when saving/loading is
// implemented to aide with fetching relevant temporal chunks.
class EntityRecordRef implements EntityRecord{
    readonly spawnTick: number;
    readonly deathTick: number | false;
    readonly id: EntityID;

    constructor(spawnTick: number, deathTick: number | false, id: EntityID, record: EntityVector[]){
        this.spawnTick = spawnTick;
        this.deathTick = deathTick;
        this.id = id;

        // immutable
        Object.freeze(this);
    }

    get fromTick(){
        return this.spawnTick;
    }

    get untilTick(){
        return this.deathTick;
    }

    fetch(tick: number){
        return []; // placeholder
    }
}

// This represents any data for a tracked storm as monitored by an agency
// that cannot be derived from the physical entity record (i.e. numbering,
// naming, basin-related stats, etc.)
class TrackedStorm{
    readonly id: EntityID;

    constructor(id: EntityID){
        this.id = id;
    }
}

// Specifies details for an entity type, such as vector size, which components are
// recorded, its simulation step function, its inclusion in models, etc.
// Does not use regular JS class inheritance as simulation definitions including
// entity specs are to be compiled from JSON data
class EntitySpec{
    constructor(){
    }
}
