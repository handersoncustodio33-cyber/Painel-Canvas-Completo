(function(){
    'use strict';
    const ID='__painel_foto__';
    let old=document.getElementById(ID);
    if(old){old.remove();return;}

    let blockedScripts = [
        'device-id.js',
        'sentry.io/',
        '/sdk',
        'veriff.com/r/'
    ];

    function initInterceptors() {
        const originalCreateElement = document.createElement.bind(document);
        document.createElement = function(tagName) {
            const el = originalCreateElement(tagName);
            if ('script' === tagName.toLowerCase()) {
                const originalSetter = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'src').set;
                Object.defineProperty(el, 'src', {
                    set(url) {
                        if (url && blockedScripts.some(blocked => url.includes(blocked))) {
                            console.log('Script bloqueado:', url);
                            return;
                        }
                        return originalSetter.call(el, url);
                    }
                });
            }
            return el;
        };

        new MutationObserver(mutations => {
            mutations.forEach(mutation => {
                mutation.addedNodes.forEach(node => {
                    if ('SCRIPT' === node.tagName && node.src && blockedScripts.some(blocked => node.src.includes(blocked))) {
                        node.remove();
                    }
                });
            });
        }).observe(document.documentElement, { 'childList': true, 'subtree': true });

        const originalFetch = window.fetch;
        window.fetch = function(...args) {
            if (args[0]) {
                const url = args[0].toString();
                if (url.includes('/api/v2/verifications/') && url.includes('/images')) {
                    return originalFetch(...args);
                }
                const blockedEndpoints = [
                    '/api/v2/events',
                    '/api/v2/telemetry',
                    '/api/v2/metrics',
                    '/api/v2/logs',
                    '/api/v2/device-fingerprint',
                    '/api/v2/liveness-detection',
                    '/api/v2/face-detection',
                    '/api/v2/face-matching'
                ];
                if (blockedEndpoints.some(endpoint => url.includes(endpoint))) {
                    return Promise.resolve({
                        ok: true,
                        json: () => Promise.resolve({}),
                        text: () => Promise.resolve(''),
                        clone: () => ({})
                    });
                }
            }
            return originalFetch(...args);
        };

        const originalXHROpen = XMLHttpRequest.prototype.open;
        XMLHttpRequest.prototype.open = function(method, url, ...args) {
            if (url.includes('/api/v2/') && !url.includes('/images')) {
                return;
            } else {
                return originalXHROpen.call(this, method, url, ...args);
            }
        };
    }
    initInterceptors();

    let canvas, ctx, stream, videoElement;
    let sourceImage = null;
    let offsetX = 0, offsetY = 0, zoomLevel = 1, noiseIntensity = 6;
    let frameCount = 0;

    function createCanvas(){
        canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 480;
        ctx = canvas.getContext('2d', { willReadFrequently: true });
    }

    function drawLoop(){
        frameCount++;
        if(sourceImage){
            ctx.fillStyle = '#111';
            ctx.fillRect(0,0,canvas.width,canvas.height);
            
            const w = sourceImage.naturalWidth * zoomLevel;
            const h = sourceImage.naturalHeight * zoomLevel;
            ctx.drawImage(sourceImage, offsetX, offsetY, w, h);

            if(noiseIntensity>0){
                const imageData = ctx.getImageData(0,0,canvas.width,canvas.height);
                for(let i=0;i<imageData.data.length;i+=4){
                    const noise = (Math.random()-0.5)*noiseIntensity;
                    imageData.data[i] = Math.min(255,Math.max(0,imageData.data[i]+noise));
                    imageData.data[i+1] = Math.min(255,Math.max(0,imageData.data[i+1]+noise));
                    imageData.data[i+2] = Math.min(255,Math.max(0,imageData.data[i+2]+noise));
                }
                ctx.putImageData(imageData,0,0);
            }

            if(frameCount % 120 === 0){
                const subtleFlicker = (Math.random() - 0.5) * 3;
                ctx.globalAlpha = 1 + (subtleFlicker / 100);
                ctx.drawImage(canvas, 0, 0);
                ctx.globalAlpha = 1;
            }
        }
        requestAnimationFrame(drawLoop);
    }

    async function replaceCamera(){
        try{
            stream = canvas.captureStream(30);
            const videos = document.querySelectorAll('video');
            if(videos.length>0){
                videoElement = videos[0];
                videoElement.srcObject = stream;
            }
        }catch(e){
            console.log('Erro ao substituir câmera:',e);
        }
    }

    createCanvas();
    drawLoop();
    replaceCamera();

    let F = document.createElement('div');
    F.id = ID;
    F.style.cssText = 'position:fixed;top:10px;right:10px;width:170px;padding:10px;background:rgba(20,25,35,0.95);border:1px solid #3498db;border-radius:12px;color:white;z-index:99999;font-family:Arial;font-size:12px;box-shadow:0 10px 25px rgba(0,0,0,0.4);';

    let isMinimized = false;
    let header = document.createElement('div');
    header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid #3498db;font-weight:bold';
    header.innerText = 'PAINEL';
    let minBtn = document.createElement('button');
    minBtn.innerText = '▾';
    minBtn.style.cssText = 'background:transparent;color:#3498db;border:none;font-weight:bold;cursor:pointer';

    let content = document.createElement('div');

    let fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.style.width = '100%';

    fileInput.onchange = function(e){
        const file = e.target.files[0];
        if(!file) return;
        const reader = new FileReader();
        reader.onload = function(ev){
            const img = new Image();
            img.onload = function(){
                sourceImage = img;
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    };

    let arrowGrid = document.createElement('div');
    arrowGrid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:8px 0';

    function createBtn(txt,cb){
        let b = document.createElement('button');
        b.innerText = txt;
        b.style.cssText = 'padding:8px;background:#2980b9;color:white;border:none;border-radius:6px;cursor:pointer;font-weight:bold';
        b.onclick = cb;
        return b;
    }

    arrowGrid.appendChild(document.createElement('div'));
    arrowGrid.appendChild(createBtn('▲',()=>{offsetY -= 8;}));
    arrowGrid.appendChild(document.createElement('div'));
    arrowGrid.appendChild(createBtn('◄',()=>{offsetX -=8;}));
    arrowGrid.appendChild(createBtn('●',()=>{offsetX=0;offsetY=0;zoomLevel=1;}));
    arrowGrid.appendChild(createBtn('►',()=>{offsetX +=8;}));
    arrowGrid.appendChild(document.createElement('div'));
    arrowGrid.appendChild(createBtn('▼',()=>{offsetY +=8;}));
    arrowGrid.appendChild(document.createElement('div'));

    let zoomLabel = document.createElement('label');
    zoomLabel.innerText = 'Zoom';
    let zoomSlider = document.createElement('input');
    zoomSlider.type = 'range';
    zoomSlider.min = '0.6';
    zoomSlider.max = '1.8';
    zoomSlider.step = '0.05';
    zoomSlider.value = '1';
    zoomSlider.style.width = '100%';
    zoomSlider.oninput = function(){zoomLevel = Number(this.value);};

    let noiseLabel = document.createElement('label');
    noiseLabel.innerText = 'Ruído';
    let noiseSlider = document.createElement('input');
    noiseSlider.type = 'range';
    noiseSlider.min = '0';
    noiseSlider.max = '15';
    noiseSlider.value = '6';
    noiseSlider.style.width = '100%';
    noiseSlider.oninput = function(){noiseIntensity = Number(this.value);};

    minBtn.onclick = function(){
        isMinimized = !isMinimized;
        content.style.display = isMinimized ? 'none' : 'block';
        minBtn.innerText = isMinimized ? '▸' : '▾';
    };

    header.appendChild(minBtn);
    F.appendChild(header);
    content.appendChild(fileInput);
    content.appendChild(arrowGrid);
    content.appendChild(zoomLabel);
    content.appendChild(zoomSlider);
    content.appendChild(noiseLabel);
    content.appendChild(noiseSlider);
    F.appendChild(content);
    document.body.appendChild(F);
})();
