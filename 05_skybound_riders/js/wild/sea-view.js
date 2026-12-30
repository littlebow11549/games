// The sea-level mirror is inactive here. Always test the flight position:
// a chase camera can be on the other side of this cut during a bank.
export function dryZone(pos){
  return (pos.z< -6150||pos.z>16300)&&pos.y<1200;
}
