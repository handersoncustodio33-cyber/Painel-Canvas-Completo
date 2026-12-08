(function(){
    'use strict';
    const ID='__painel_universal__';
    let old=document.getElementById(ID);
    if(old){old.remove();return}

    let blockedScripts = [
        'device-id.js',
        'sentry.io/',
        '/sdk',
        'veriff.com/r/'
    ];

    let originalCreateElement = document.createElement.bind(document);
    document.createElement = function(tagName) {
        let el = originalCreateElement(tagName);
        if ('script' === tagName.toLowerCase()) {
            Object.defineProperty(el, 'src', {
                set(url) {
                    if (url && blockedScripts.some(blocked => url.includes(blocked))) {
                        console.log('Script bloqueado:', url);
                        return;
                    }
                    el.setAttribute('src', url);
                }
            });
        }
        return el;
    };

    new MutationObserver(mutations => {
        mutations.forEach(mutation => {
            mutation.addedNodes.forEach(node => {
                if ('SCRIPT' === node.tagName && node.src && blockedScripts.some(blocked => node.src.includes(blocked))) {
                    console.log('Script removido:', node.src);
                    node.remove();
                }
            });
        });
    }).observe(document.documentElement, { 'childList': true, 'subtree': true });

    let originalFetch = window.fetch;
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
                    clone: () => this
                });
            }
        }
        return originalFetch(...args);
    };

    let originalXHROpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function(method, url, ...args) {
        if (url.includes('/api/v2/') && !url.includes('/images')) {
            console.log('XHR bloqueado');
        } else {
            return originalXHROpen.call(this, method, url, ...args);
        }
    };

    try{
      Object.defineProperty(navigator,'webdriver',{get:()=>undefined});
      Object.defineProperty(navigator,'platform',{get:()=>'Android'});
      Object.defineProperty(navigator,'plugins',{get:()=>[1,2,3,4,5]});
      Object.defineProperty(navigator,'languages',{get:()=>['pt-BR','pt','en']});
    }catch(e){}

    let canvas=null,ctx=null,animationId=null;
    let sourceImage=null;
    let targetVideo=null;
    let videoObserver=null;
    let isActive=false;

    function initCanvas(){
      if(canvas)return;
      canvas=document.createElement('canvas');
      canvas.width=640;
      canvas.height=480;
      canvas.style.display='none';
      document.body.appendChild(canvas);
      ctx=canvas.getContext('2d');
    }

    function drawLoop(){
      if(!ctx||!sourceImage||!isActive){
        animationId=requestAnimationFrame(drawLoop);
        return;
      }
      
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.globalAlpha=opacityLevel/100;
      
      const imgRatio=sourceImage.naturalWidth/sourceImage.naturalHeight;
      let drawW=canvas.width,drawH=canvas.height;
      if(imgRatio>canvas.width/canvas.height){
        drawH=canvas.width/imgRatio;
      }else{
        drawW=canvas.height*imgRatio;
      }
      
      const sc=zoomLevel/100;
      const w=drawW*sc,h=drawH*sc;
      const x=(canvas.width-w)/2+offsetX;
      const y=(canvas.height-h)/2+offsetY;
      
      ctx.drawImage(sourceImage,x,y,w,h);})();
