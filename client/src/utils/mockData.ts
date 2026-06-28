import type { Room, Table, Seat, RoomStats } from '../types';

// Seeded random number generator to keep initial state consistent on refresh (optional) or standard Math.random.
// We'll use standard Math.random for realism, but seed it with a base occupancy rate.
const generateSeats = (
  tableId: string,
  count: number,
  roomNumber: number,
  startSeatNum: number,
  occupancyProbability: number
): { seats: Seat[]; nextSeatNum: number } => {
  const seats: Seat[] = [];
  let currentNum = startSeatNum;

  for (let i = 0; i < count; i++) {
    const isOccupied = Math.random() < occupancyProbability;
    seats.push({
      id: `r${roomNumber}-t${tableId}-s${currentNum}`,
      number: currentNum,
      isOccupied,
      tableId,
      roomNumber,
      occupiedAt: isOccupied
        ? new Date(Date.now() - Math.floor(Math.random() * 4 * 60 * 60 * 1000)).toISOString() // occupied in last 4 hours
        : undefined,
    });
    currentNum++;
  }

  return { seats, nextSeatNum: currentNum };
};

export const generateMockRooms = (): Room[] => {
  const rooms: Room[] = [];

  // --- ROOM 1: Main Hall (Standard Tables, 96 seats total) ---
  const room1Tables: Table[] = [];
  let r1SeatCounter = 1;
  const r1Rows = 4;
  const r1Cols = 6;
  const r1Occupancy = 0.55; // 55% occupied

  for (let r = 1; r <= r1Rows; r++) {
    for (let c = 1; c <= r1Cols; c++) {
      const tableId = `1-${r}-${c}`;
      const { seats, nextSeatNum } = generateSeats(tableId, 4, 1, r1SeatCounter, r1Occupancy);
      r1SeatCounter = nextSeatNum;

      room1Tables.push({
        id: tableId,
        name: `Table T-${r}-${c}`,
        seats,
        row: r,
        col: c,
      });
    }
  }

  rooms.push({
    number: 1,
    name: 'Main Reading Room (GF)',
    description: 'Ground Floor main study hall. Ideal for general study and collaborative work.',
    tables: room1Tables,
  });

  // --- ROOM 2: Research Study Wing (Mix of 6-seat and 4-seat tables, 88 seats total) ---
  const room2Tables: Table[] = [];
  let r2SeatCounter = 1;
  const r2Rows = 4;
  const r2Cols = 4;
  const r2Occupancy = 0.65; // 65% occupied

  for (let r = 1; r <= r2Rows; r++) {
    for (let c = 1; c <= r2Cols; c++) {
      const tableId = `2-${r}-${c}`;
      // Alternate between large collaborative tables (6 seats) and standard ones (4 seats)
      const seatCount = (r + c) % 2 === 0 ? 6 : 4;
      const { seats, nextSeatNum } = generateSeats(tableId, seatCount, 2, r2SeatCounter, r2Occupancy);
      r2SeatCounter = nextSeatNum;

      room2Tables.push({
        id: tableId,
        name: `Desk D-${r}-${c}`,
        seats,
        row: r,
        col: c,
      });
    }
  }

  rooms.push({
    number: 2,
    name: 'Research & PG Section (FF)',
    description: 'First Floor section dedicated for Postgraduates and Research Scholars. High speed LAN desks.',
    tables: room2Tables,
  });

  // --- ROOM 3: Quiet Study Zone (Individual cubicles and 4-seat desks, 44 seats total) ---
  const room3Tables: Table[] = [];
  let r3SeatCounter = 1;
  const r3Occupancy = 0.4; // 40% occupied

  // Let's make a grid for Room 3
  // 6 standard tables (4 seats) and 8 cubicles (1 seat)
  // Grid size: 4 rows, 4 columns
  // Standard tables will be at cols 1 & 2, Cubicles at cols 3 & 4
  for (let r = 1; r <= 4; r++) {
    for (let c = 1; c <= 4; c++) {
      const tableId = `3-${r}-${c}`;
      let seatCount = 4;
      let tableName = `Table Q-${r}-${c}`;

      if (c > 2) {
        seatCount = 1;
        tableName = `Cubicle C-${r}-${c - 2}`;
      }

      const { seats, nextSeatNum } = generateSeats(tableId, seatCount, 3, r3SeatCounter, r3Occupancy);
      r3SeatCounter = nextSeatNum;

      room3Tables.push({
        id: tableId,
        name: tableName,
        seats,
        row: r,
        col: c,
      });
    }
  }

  rooms.push({
    number: 3,
    name: 'Silent Zone (SF)',
    description: 'Second Floor silent area. Strictly individual study cubicles. Pin-drop silence required.',
    tables: room3Tables,
  });

  return rooms;
};

export const calculateRoomStats = (room: Room): RoomStats => {
  let totalSeats = 0;
  let occupiedSeats = 0;

  room.tables.forEach((table) => {
    table.seats.forEach((seat) => {
      totalSeats++;
      if (seat.isOccupied) {
        occupiedSeats++;
      }
    });
  });

  const availableSeats = totalSeats - occupiedSeats;
  const occupancyRate = totalSeats > 0 ? (occupiedSeats / totalSeats) * 100 : 0;

  return {
    totalSeats,
    occupiedSeats,
    availableSeats,
    occupancyRate,
  };
};
