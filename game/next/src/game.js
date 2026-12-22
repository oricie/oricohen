// Missions, combat, HUD, story, sound. main.js calls update(dt,t) every frame after the aircraft has moved.
// ctx: S = aircraft state {p position, yaw, v forward speed m/s, vy, pitch, roll, free}, K = held keys by KeyboardEvent.code,
// H.g = Apache group, TR.cars, PP = crowd, buildings = [{x0,x1,z0,z1,h}], SX/SZ = streets {p centre, w half carriageway, s sidewalk}, hit(point,radius).
export async function createGame(ctx){return{update(dt,t){}};}
