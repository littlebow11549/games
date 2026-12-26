// AR-075-M1: every campaign stage has an explicit surface set. Never fall back to forest stone.
export const MATERIAL_PROFILES={
 '1-0':{name:'宿舍',floor:'wood',wall:'plaster',trim:'wood',tile:4,roughness:.62},
 '1-1':{name:'校園長廊',floor:'pavers',wall:'plaster',trim:'wood',water:true,tile:4,roughness:.78},
 '1-2':{name:'籃球場',floor:'court',wall:'plaster',tile:4,roughness:.9},
 '1-3':{name:'操場／教官室',floor:'pavers',wall:'plaster',tile:4,tint:'#e1c8bc',roughness:.82},
 '1-4':{name:'校門',floor:'pavers',wall:'plaster',tile:4,tint:'#c8cce4',roughness:.72},
 '2-1':{name:'黑森林',floor:'floor',wall:'plaster',rock:true,water:true,tile:4.6,roughness:.77},
 '2-2':{name:'夜村',floor:'pavers',wall:'plaster',trim:'wood',tile:3.5,roughness:.48},
 '3-0':{name:'加班辦公桌',floor:'carpet',wall:'plaster',trim:'wood',tile:3,tint:'#b5c4e5',roughness:1},
 '3-1':{name:'大廳',floor:'marble',wall:'plaster',metal:true,tile:5,roughness:.38},
 '3-2':{name:'開放辦公室',floor:'carpet',wall:'plaster',tile:3,tint:'#d7bed0',roughness:1},
 '3-3':{name:'會議室',floor:'carpet',wall:'plaster',trim:'wood',tile:3,tint:'#a9bfe8',roughness:1},
 '3-4':{name:'客服部',floor:'carpet',wall:'plaster',tile:3,tint:'#a8d2cb',roughness:1},
 '3-5':{name:'老闆辦公室',floor:'wood',wall:'wood',trim:'wood',metal:true,tile:4,tint:'#e4c6ab',roughness:.46},
 '3-6':{name:'財務部',floor:'jade',wall:'jade',metal:true,tile:5,roughness:.4},
 '3-7':{name:'跨部門',floor:'marble',wall:'plaster',tile:4.5,tint:'#d2e7ec',roughness:.5},
 '4-1':{name:'董事長室',floor:'obsidian',wall:'obsidian',metal:true,tile:5,roughness:.34},
};
export const MATERIAL_STAGES=Object.keys(MATERIAL_PROFILES);
