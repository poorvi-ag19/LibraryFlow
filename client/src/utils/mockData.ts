import type { Room, Table, Seat, RoomStats } from '../types';

// Seeded random number generator to keep initial state consistent on refresh (optional) or standard Math.random.
// We'll use standard Math.random for realism, but seed it with a base occupancy rate.
const generateSeats = (
  tableId: string,
  count: number,
  roomNumber: number,
  startSeatNum: number
): { seats: Seat[]; nextSeatNum: number } => {
  const seats: Seat[] = [];
  let currentNum = startSeatNum;

  for (let i = 0; i < count; i++) {
    const isOccupied = false; // Always vacant by default
    seats.push({
      id: `r${roomNumber}-t${tableId}-s${currentNum}`,
      number: currentNum,
      isOccupied,
      tableId,
      roomNumber,
      occupiedAt: undefined,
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

  for (let r = 1; r <= r1Rows; r++) {
    for (let c = 1; c <= r1Cols; c++) {
      const tableId = `1-${r}-${c}`;
      const { seats, nextSeatNum } = generateSeats(tableId, 4, 1, r1SeatCounter);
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

  for (let r = 1; r <= r2Rows; r++) {
    for (let c = 1; c <= r2Cols; c++) {
      const tableId = `2-${r}-${c}`;
      // Alternate between large collaborative tables (6 seats) and standard ones (4 seats)
      const seatCount = (r + c) % 2 === 0 ? 6 : 4;
      const { seats, nextSeatNum } = generateSeats(tableId, seatCount, 2, r2SeatCounter);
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

      const { seats, nextSeatNum } = generateSeats(tableId, seatCount, 3, r3SeatCounter);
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

/**
 * Dynamically generates 500 mock student profiles for testing search functionality
 */
export const generateMockStudentRegistry = (): Record<string, { name: string; email: string; branch: string; year: string }> => {
  const registry: Record<string, { name: string; email: string; branch: string; year: string }> = {};
  const branches = [
    'Computer Science & Engineering',
    'Electronics Engineering',
    'Mechanical Engineering',
    'Civil Engineering',
    'Chemical Engineering',
    'Metallurgical Engineering',
    'Electrical Engineering',
    'Pharmaceutical Engineering'
  ];
  const firstNames = ['Aarav', 'Vihaan', 'Aditya', 'Sai', 'Arjun', 'Kabir', 'Rohan', 'Krishna', 'Ishaan', 'Dev', 'Ananya', 'Diya', 'Ira', 'Sana', 'Kiara', 'Aanya', 'Riya', 'Pari', 'Sanya', 'Meera'];
  const lastNames = ['Sharma', 'Verma', 'Iyer', 'Patel', 'Sen', 'Gupta', 'Kumar', 'Singh', 'Joshi', 'Mehta', 'Nair', 'Reddy', 'Rao', 'Das', 'Choudhury', 'Banerjee', 'Mishra', 'Pandey', 'Saxena', 'Trivedi'];
  const years = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

  // Generate 500 students with realistic roll numbers
  for (let i = 1; i <= 500; i++) {
    const yearPrefix = 20 + Math.floor(Math.random() * 4); // years 2020-2023 (prefix 20, 21, 22, 23)
    const rollSuffix = String(i).padStart(3, '0');
    const rollNo = `${yearPrefix}12${rollSuffix}`; // e.g., 2112001
    
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const name = `${firstName} ${lastName}`;
    
    const branch = branches[Math.floor(Math.random() * branches.length)];
    const year = years[2024 - (2000 + yearPrefix)] || '3rd Year';
    
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${branch.split(' ')[0].toLowerCase()}${yearPrefix}@itbhu.ac.in`;
    
    registry[rollNo] = { name, email, branch, year };
  }
  
  // Hardcode specific test profiles
  registry['2112345'] = { name: 'Aditya Agarwal', email: 'aditya.agarwal.cse21@itbhu.ac.in', branch: 'Computer Science & Engineering', year: '3rd Year' };
  registry['2112001'] = { name: 'Aarav Sharma', email: 'aarav.sharma.cse21@itbhu.ac.in', branch: 'Computer Science & Engineering', year: '3rd Year' };
  registry['2112002'] = { name: 'Ananya Iyer', email: 'ananya.iyer.ece21@itbhu.ac.in', branch: 'Electronics Engineering', year: '3rd Year' };

  return registry;
};
