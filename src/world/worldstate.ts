import { Mut } from '../util';

// use sequential numerical entity IDs for now
// may replace with UUID generator
export type EntityID = number;
let entityIdCounter: EntityID = 0;

export type EntityAttributeCollection = {readonly [key: string]: number};

// Immutable representation of the present state of a spawned
// entity, including a collection of named attributes.
// An attribute is a numerical value belonging to an entity to be
// updated by the simulation step every tick. (e.g. coordinates, pressure,
// etc. for storms; readiness, damage, etc. for cities)
export class EntityState{
    readonly id: EntityID;
    readonly type: string;
    readonly attributes: EntityAttributeCollection;

    constructor(id: EntityID, type: string, attributeData: EntityAttributeCollection){
        this.id = id;
        this.type = type;
        this.attributes = Object.assign(Object.create(null), attributeData);
    }
}

export function generateEntityId(): EntityID{
    return entityIdCounter++;
}

type IdToEntityMap = {readonly [key: EntityID]: EntityState};

// An immutable collection of all entities in the world,
// representing the simulation state at the current tick.
export class WorldState{
    readonly tick: number;
    readonly entities: readonly EntityState[];
    readonly entitiesById: IdToEntityMap;

    constructor(tick: number, entities: EntityState[]){
        this.tick = tick;
        this.entities = [...entities];
        let idMap: Mut<IdToEntityMap> = {};
        for(let e of this.entities)
            idMap[e.id] = e;
        this.entitiesById = idMap;
    }
}
