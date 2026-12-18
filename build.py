s=open('src/shell.html').read()
js=''.join(open('src/app%d.js'%i).read() for i in (1,2,3))
assert '</script' not in js
open('index.html','w').write(s.replace('/*APP*/',js))
open('/tmp/sb.js','w').write(js)
print(len(js.splitlines()),'lines js;',len(s)+len(js),'bytes')
