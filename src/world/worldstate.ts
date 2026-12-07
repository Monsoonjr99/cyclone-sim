// use sequential numerical entity IDs for now
// may replace with UUID generator
export type EntityID = number;
// let entityIdCounter: EntityID = 0;

export type AttributeVector = number[];

// Immutable representation of the present state of a spawned
// entity, including a vector of attributes.
// An attribute is a numerical value belonging to an entity to be
// updated by the simulation step every tick. (e.g. coordinates, pressure,
// etc. for storms; readiness, damage, etc. for cities)
// At runtime, attributes exist in a numerically-indexed vector;
// proper string IDs for attributes are enumerated at load time of the
// JSON-based simulation definition.
export class EntityState{
    readonly id: EntityID;
    readonly type: number;
    readonly attributeVector: AttributeVector;

    constructor(id: EntityID, type: number, attributeData: AttributeVector){
        this.id = id;
        this.type = type;
        this.attributeVector = [...attributeData];

        // immutable
        Object.freeze(this.attributeVector);
        Object.freeze(this);
    }
}

type IdToEntityMap = {[key: EntityID]: EntityState};

// An immutable collection of all entities in the world,
// representing the simulation state at the current tick.
export class WorldState{
    readonly tick: number;
    readonly entities: EntityState[];
    readonly entitiesById: IdToEntityMap;

    constructor(tick: number, entities: EntityState[]){
        this.tick = tick;
        this.entities = [...entities];
        let idMap: IdToEntityMap = {};
        for(let e of this.entities)
            idMap[e.id] = e;
        this.entitiesById = idMap;

        // immutable
        Object.freeze(this.entities);
        Object.freeze(this.entitiesById);
        Object.freeze(this);
    }
}
