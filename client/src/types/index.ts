export interface Seat {
  id: string;
  number: number;
  isOccupied: boolean;
  tableId: string;
  roomNumber: number;
  occupiedAt?: string; // ISO timestamp
  studentRollNo?: string;
  studentName?: string;
  studentEmail?: string;
  isAway?: boolean;
  awayAt?: string; // ISO timestamp
}

export interface Table {
  id: string;
  name: string;
  seats: Seat[];
  row: number; // Row index in grid (1-based or coordinate)
  col: number; // Column index in grid (1-based or coordinate)
}

export interface Room {
  number: number;
  name: string;
  description: string;
  tables: Table[];
}

export interface RoomStats {
  totalSeats: number;
  occupiedSeats: number;
  availableSeats: number;
  occupancyRate: number;
}
