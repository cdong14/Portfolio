// World units are meters. +y is up.

export const CARREL = {
  width: 1.0, // one study carrel, panel to panel
  depth: 0.65, // desk depth
  deskHeight: 0.74,
  deskThickness: 0.03,
  panelHeight: 1.3, // top of the side panels / hutch
  panelThickness: 0.03,
  hutchDepth: 0.3,
  shelfHeight: 1.12, // underside of the hutch shelf (the lamp hangs here)
};

export const ROOM = {
  height: 3.4,
  windowWallX: -3.6,
};

// Which carrel is "mine": bank A, front row, second from the window.
export const MY_SEAT = { row: 'front', index: 1 };

export const COLORS = {
  background: 0x0b1018,
  laminate: 0xb8bcb6,
  teal: 0x3d8b80,
  cream: 0xe3d8bd,
  ceiling: 0xcfcac0,
  burgundy: 0x6a2030,
  skin: 0xe0b08f,
  lampWarm: 0xffc486,
};
