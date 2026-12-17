// Handles loading of worlddef data componenets

// Due to the limitations imposed by the ParcelJS bundler, all built-in worlddef
// data assets have to be declared manually and assigned hardcoded IDs
// (at least for now - could insert a shell script at the beginning of the
// build pipeline to pre-process this at some point)
const urlData: {[key: string]: string} = {};

urlData['mapdef.earth.nasabluemarble'] = new URL('/resources/data/mapdef/earth/nasabluemarble.jpg', import.meta.url).href;
urlData['mapdef.earth.earth'] = new URL('/resources/data/mapdef/earth/earth.png', import.meta.url).href;
// using .txt extension for now to keep ParcelJS from bundling this as a JS object, as
// to fit the same URL fetch paradigm of images - maybe should just use import() as
// the bundler expects for JSON, at least for built-ins
urlData['mapdef.earth.def'] = new URL('/resources/data/mapdef/earth/def.json.txt', import.meta.url).href;

// Loaders for image-based data

async function loadImg(src: string): Promise<HTMLImageElement>{
    return new Promise((resolve, reject)=>{
        let img = document.createElement('img');
        img.onload = ()=>resolve(img);
        img.onerror = (err)=>{
            console.error(err);
            reject(err);
        };
        img.src = src;
    });
}

function extractImageData(img : HTMLImageElement){
    const cvs = document.createElement('canvas');
    cvs.width = img.width;
    cvs.height = img.height;
    const ctx = cvs.getContext('2d');
    if(ctx !== null){
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, img.width, img.height);
        return imgData;
    }else{
        console.warn("extractImageData: Failed to acquire canvas context");
        return null;
    }
}

// map fetch test code

const earthDataURL = urlData['mapdef.earth.def'];

let loaded = false;
let mapImage: HTMLImageElement, mapData: ImageData | null;

async function loadMaps(){
    // mapdef json proof of concept
    const resp = await fetch(earthDataURL);
    const earthMapdef = await resp.json();
    const mapImageURL = urlData[<string>earthMapdef.displayMap];
    const mapDataImageURL = urlData[<string>earthMapdef.elevationData];
    const [mapImage, mapDataImage] = await Promise.all([loadImg(mapImageURL), loadImg(mapDataImageURL)]);
    const mapData = extractImageData(mapDataImage);
    return {
        mapImage,
        mapData
    };
}

export async function getMaps(){
    if(loaded){
        return {
            mapImage,
            mapData
        };
    }else{
        ({mapImage, mapData} = await loadMaps());
        loaded = true;
        return {
            mapImage,
            mapData
        };
    }
}
