"""Build a file:// launcher beside a staged app. Keep index.html and SW unchanged."""
from pathlib import Path
import base64
import json
import re
import sys


def build(root):
    entry = (root/'index.html').read_text(encoding='utf-8')
    modules = {p.relative_to(root).as_posix():base64.b64encode(p.read_bytes()).decode()
               for p in sorted((root/'src/three').rglob('*.js'))}
    # Chromium and Safari often block module requests from file: pages.
    # Build the dependency graph in memory from the very same verified bytes.
    boot = r"""<script>
    (()=>{
      const sources=MODULES,urls=Object.create(null);
      function resolveModule(path){
        if(urls[path])return urls[path];
        const code=new TextDecoder().decode(Uint8Array.from(atob(sources[path]),c=>c.charCodeAt(0)));
        const dir=path.slice(0,path.lastIndexOf('/')+1);
        const linked=code.replace(/((?:from\s*|import\s*\(\s*)['"])\.\/([^'"]+\.js)(['"])/g,
          (m,opening,file,quote)=>opening+resolveModule(dir+file)+quote);
        return urls[path]=URL.createObjectURL(new Blob([linked],{type:'text/javascript'}));
      }
      window.kdPortableImport=path=>import(resolveModule('src/three/'+path));
      if(!location.hash)history.replaceState(null,'','#/atlas-tour');
    })();
    </script>""".replace('MODULES',json.dumps(modules))
    entry=re.sub(r'<link rel="manifest"[^>]*>','',entry)
    def inline(match):
        script=(root/match[1]).read_text(encoding='utf-8')
        script=script.replace("import('./three/", "window.kdPortableImport('").replace('import("./three/', 'window.kdPortableImport("')
        return '<script>'+script.replace('</script',r'<\/script')+'</script>'
    entry=re.sub(r'<script src="(src/[^"]+)" defer></script>',inline,entry)
    (root/'START.html').write_text(entry.replace('</head>',boot+'</head>'),encoding='utf-8')


if __name__=='__main__':
    build(Path(sys.argv[1]))
