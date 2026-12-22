// A *transform* is an algorithm contained in a simulation definition
// that accepts some number of named numerical *input parameters* and
// produces a collection of named numerical *output results*.
// Transforms are akin to pure functions, except that they may fetch
// additional non-constant data internally such as from entity
// attributes or random noise. Transforms do not have any side
// effects on the simulation state.
// Transforms may include environmental factor queries, entity simulation
// step algorithms, entity spawn initializers, interaction between
// entities, version upgraders, and as part of other transforms. These
// are effectively the "meat" of any simulation.
//
// A transform is defined by the contents of a JSON file, including a
// list of input parameter names and two sets of *declarations* for
// output results and *transients*. A transient is a temporary value
// local to the transform necessary in the calculation of outputs.
// A declaration consists of the name of the output result or transient
// in question, and a *transform expression* defining its value. This
// expression may be a literal numerical value, a name reference to an
// input parameter or transient, or an *operation* object, which
// consists of an operation type and a set of inputs in accordance
// to that type.
// An operation input may be another transform expression, giving them a
// nested tree structure, or in certain cases a string name of some
// external resource (e.g. another transform, a *modifier* constant of
// the simulation definition, etc.).

import { FakeWorldDef } from './worlddef';
import { GeoCoordinate } from '../geocoordinate';
import { Mut } from '../util';

type TransformIO = {readonly [key: string]: number};

export class Transform{
    // immutable
    // readonly prop: type;...

    constructor(data: object /* transform definition data from JSON here */){
        // ...
    }

    execute(input: TransformIO): TransformIO{
        // ...
        return {};
    }
}

// To make development straightforward, parse the transform definition
// tree during execution for now.
// Positing that looping through a simple array of steps might be more
// performant than recursing through a tree on every use of a transform
// in every simulation step, transforms may later be *built* upon load,
// recursing once to flatten the tree. This may or may not provide any
// gain in a high-level language like JS; will need testing.


// -- Operations -- //

enum MapDataColorChannels {
    Red,
    Green,
    Blue
}

// extract raw data - used by mapdef-specific extractor
function extractMapDataValue(mapData : ImageData, latitude : number, longitude : number, channel : MapDataColorChannels){
    const x = Math.floor(mapData.width * (longitude + 180) / 360);
    const y = Math.floor(mapData.height * (-latitude + 90) / 180);
    return mapData.data[4 * (mapData.width * y + x) + channel];
}

function lerp(a: number, b: number, p: number){
    return a + p * (b - a);
}



// -- fake transform for testing purposes -- //

export function fakeEvolveTransform(worldDef: FakeWorldDef, tick: number, input: TransformIO): TransformIO{
    const testStorm: Mut<TransformIO> = Object.assign(Object.create(null), input);
    const oldPos = {latitude: testStorm.latitude, longitude: testStorm.longitude};
    const motion = {x: testStorm.motionX, y: testStorm.motionY};
    const newPos = GeoCoordinate.addMovement(oldPos, motion);
    const newDir = Math.PI / 2 - GeoCoordinate.directionToward(newPos, oldPos) * Math.PI / 180 + Math.PI;
    const oldDir = Math.atan2(motion.y, motion.x);
    testStorm.latitude = newPos.latitude;
    testStorm.longitude = newPos.longitude;
    const rotateMotionBy = newDir - oldDir;
    let newMotionX = motion.x * Math.cos(rotateMotionBy) - motion.y * Math.sin(rotateMotionBy);
    let newMotionY = motion.x * Math.sin(rotateMotionBy) + motion.y * Math.cos(rotateMotionBy);
    newMotionX += Math.random() * 1.4 - 0.7 + Number(Math.random() < 0.35) * (Math.random() * 6 - 3) + (Math.abs(testStorm.latitude) < 20 ? -0.15 : Math.abs(testStorm.latitude) > 30 ? 0.2 : 0);
    newMotionY += Math.random() * 1.4 - 0.7 + Number(Math.random() < 0.35) * (Math.random() * 6 - 3) + (Math.abs(testStorm.latitude) > 17 && Math.abs(testStorm.latitude) < 43 ? Math.sign(testStorm.latitude) * 0.15 : 0);
    if(Math.hypot(newMotionX, newMotionY) > 18){
        const s = Math.hypot(newMotionX, newMotionY) / 18;
        newMotionX /= s;
        newMotionY /= s;
    }
    testStorm.motionX = newMotionX;
    testStorm.motionY = newMotionY;

    const landVal = fakeLandDataExtractor(worldDef, testStorm.latitude, testStorm.longitude);
    const sst = fakeSSTField(worldDef, testStorm.latitude, testStorm.longitude, tick);
    if(landVal === 2){
        testStorm.wind += (Math.random() - 1.7) * 4.375;
        testStorm.mountainShredded = 1;
    }else if(landVal === 1)
        testStorm.wind += (Math.random() - 0.7) * 4.375;
    else
        testStorm.wind += (Math.random() - 0.5 + 0.02 * (sst - 26)) * 4.375;
    const hemisphereCorrectness = (testStorm.sh ? -1 : 1) * testStorm.latitude;
    if(hemisphereCorrectness < 0)
        testStorm.wind += 0.2 * hemisphereCorrectness;
    if(testStorm.mountainShredded){
        if(testStorm.wind > 50)
            testStorm.wind -= (testStorm.wind - 50) * 0.1;
        if(landVal === 0 && Math.random() < 0.001)
            testStorm.mountainShredded = 0;
    }
    return testStorm;
}

export function fakeLandDataExtractor(worldDef: FakeWorldDef, latitude: number, longitude: number){
    const isLand = extractMapDataValue(worldDef.mapData, latitude, longitude, MapDataColorChannels.Green);
    const elevation = extractMapDataValue(worldDef.mapData, latitude, longitude, MapDataColorChannels.Red);
    if(elevation >= 50)
        return 2;
    else if(isLand > 0)
        return 1;
    else
        return 0;
}

export function fakeSSTField(worldDef: FakeWorldDef, latitude: number, longitude: number, tick: number){
    const latitudeBiasesPerLongitude = [
        // [longitude, bias]
        [-180, -5],
        [-105, 0],
        [-90, 10],
        [-50, 10],
        [-40, 3],
        [0, 0],
        [80, 0],
        [90, 8],
        [155, 7],
        [180, -5],
    ];
    let bias = 0;
    for(let i = 1; i < latitudeBiasesPerLongitude.length; i++){
        const [l0, b0, l1, b1] = [...latitudeBiasesPerLongitude[i-1], ...latitudeBiasesPerLongitude[i]];
        if(longitude <= l1){
            const percent = (longitude - l0) / (l1 - l0);
            bias = lerp(b0, b1, percent);
            break;
        }
    }
    const controlPoints = [
        // [latitude, offSeason, peakSeason]
        [90, -3, -1],
        [60 + bias / 3, -1, 6],
        [55 + bias / 2, 10, 20],
        [40 + bias, 18, 25],
        [10 + bias / 5, 28, 30.5],
        [0, 29, 29]
    ];
    const absLatitude = Math.abs(latitude);
    const seasonCurve = -Math.cos(2 * Math.PI * tick / (24 * 365.25) - Math.PI / 3) / 2 + 0.5;
    for(let i = 1; i < controlPoints.length; i++){
        const [l0, o0, p0, l1, o1, p1] = [...controlPoints[i-1], ...controlPoints[i]];
        if(absLatitude >= l1){
            const percent = (absLatitude - l0) / (l1 - l0);
            const o = lerp(o0, o1, percent);
            const p = lerp(p0, p1, percent);
            return lerp(o, p, latitude < 0 ? 1 - seasonCurve : seasonCurve);
        }
    }

    return 26;
}
