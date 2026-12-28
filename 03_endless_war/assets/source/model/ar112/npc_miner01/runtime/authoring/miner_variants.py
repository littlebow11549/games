import json,struct,copy,os
D=os.path.dirname(os.path.abspath(__file__));p=D+'/AR112_npc_miner01_game.glb';raw=open(p,'rb').read();magic,ver,tot=struct.unpack('<III',raw[:12]);length,typ=struct.unpack('<II',raw[12:20]);g=json.loads(raw[20:20+length]);data=raw[20+length:]
idx=next(i for i,m in enumerate(g['materials']) if m['name']=='Miner_Uniform_shared_atlas');variants=[{'name':'原始橘色','height_m':1.75,'baseColorFactor':[1,1,1,1]},{'name':'暖銅紅','height_m':1.82,'baseColorFactor':[.92,.66,.62,1]},{'name':'古金橙','height_m':1.67,'baseColorFactor':[.76,.94,.72,1]}]
for i,v in enumerate(variants):
 if i==0:v['material']=idx;continue
 mat=copy.deepcopy(g['materials'][idx]);mat['name']='Miner_Uniform_'+str(i+1);mat['pbrMetallicRoughness']['baseColorFactor']=v['baseColorFactor'];v['material']=len(g['materials']);g['materials'].append(mat)
for m in g['meshes']:
 for pr in m['primitives']:
  if pr.get('material')==idx:pr.setdefault('extensions',{})['KHR_materials_variants']={'mappings':[{'material':v['material'],'variants':[i]}for i,v in enumerate(variants)]}
g.setdefault('extensionsUsed',[]).append('KHR_materials_variants');g.setdefault('extensions',{})['KHR_materials_variants']={'variants':[{'name':v['name']}for v in variants]}
js=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*((-len(js))%4);buf=struct.pack('<III',magic,ver,20+len(js)+len(data))+struct.pack('<II',len(js),typ)+js+data
open(D+'/AR112_npc_miner01_game_variants.glb','wb').write(buf)
json.dump({'base':'AR112_npc_miner01_game_variants.glb','atlas':'one original 1024 atlas, PBR maps shared','material_slot':'Miner_Uniform_shared_atlas','engine_fallback':'clone only uniform material and multiply baseColorFactor; preserve same atlas & geometry; no beam baked','variants':variants,'instance_count':12},open(D+'/miner_variants.json','w'),ensure_ascii=False,indent=2)
print('variant count',len(variants),'textures',len(g['textures']),'images',len(g['images']))
