// Your ride, from the living map's own garage (Howard, 2027-01-01: "Car selection should be like the living map").
// The cars, bikes and their handling are kc-drive.js, the same file Kansas City 3D drives on. Here they get African ground.
/** Loads the garage. It is fetched after the game is on screen, so a slow network never holds Africa up. */
export async function openGarage({ scene, heightAt, blocked, limit }) {
  const { Drive, GARAGE } = await import('/casino-floor/kc-drive.js');
  const rides = [...GARAGE.map((g, i) => ({ key: 'garage-' + i, ...g })),
    { key: 'van', name: 'Van', kind: 'cargo', color: 0xe8e6df, accel: 4.6, top: 30, steer: 0.44, wheelbase: 3.7 }];
  const drive = new Drive(scene, { ground: heightAt, blocked: (x, z, r) => Math.abs(x) > limit() || Math.abs(z) > limit() || blocked(x, z, r) });
  const tilt = () => {
    const s = drive.state, c = drive.car, sin = Math.sin(s.yaw), cos = Math.cos(s.yaw), a = 1.4, b = 0.8, y = (f, r) => heightAt(s.x + sin * f + cos * r, s.z + cos * f - sin * r);
    c.rotation.order = 'YXZ'; c.rotation.x = -Math.atan2(y(a, 0) - y(-a, 0), 2 * a); c.rotation.z = Math.atan2(y(0, b) - y(0, -b), 2 * b);
  };
  return {
    rides, drive, current: null,
    get parked() { return drive.car; },
    /** Bring this ride to x, z and get in. */
    take(key, x, z, yaw) { const r = rides.find((q) => q.key === key); if (!r) return null; if (drive.car) drive.leave(); drive.useSpec(r); drive.enter(x, z, yaw); tilt(); this.current = r; return r; },
    putAway() { drive.leave(); this.current = null; },
    stop() { drive.state.v = 0; },
    step(dt, input) { const s = drive.update(dt, input); tilt(); return s; },
  };
}
export const mph = (v) => Math.round(Math.abs(v) * 2.237);
/** What the button says under the name, in plain words. */
export const rideNote = (r) => `${r.small ? 'pedal it' : r.bike ? 'motorcycle' : r.mine ? 'Howard\u2019s own' : 'from the garage'} · up to ${mph(r.top)} mph`;
