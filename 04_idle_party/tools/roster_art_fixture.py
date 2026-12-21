"""Resolve player-facing character art in the active game, including per-character overrides."""

def roster_art(page):
    return page.evaluate("""async ()=>{
        const {ROSTER}=await import('./js/model.js');
        const {cardArt,cardPortrait}=await import('./js/card-art.js');
        return Object.fromEntries(ROSTER.map(({id})=>[id,{card:cardArt(id),face:cardPortrait(id)}]));
    }""")
