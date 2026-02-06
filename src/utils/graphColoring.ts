// src/utils/studentAssignment.ts
import { Point } from '../../pkg/p_dispersion';

export interface Student {
    id: string;
    name: string;
}

export interface Assignment {
    student: Student;
    point: Point;
    hasConflict?: boolean;
}

// A record of a completed exam layout
export interface ExamRecord {
    id: number;
    assignments: Assignment[];
}

// --------------------------------------------------------
// Helper: Check if two points are 8-way neighbors
// --------------------------------------------------------
const isNeighbor = (p1: Point, p2: Point): boolean => {
    // Point from WASM has x and y properties
    const dx = Math.abs(p1.x - p2.x);
    const dy = Math.abs(p1.y - p2.y);
    // 8-direction adjacency means distance is exactly 1 in either or both axes
    return dx <= 1 && dy <= 1 && !(dx === 0 && dy === 0);
};

// --------------------------------------------------------
// 1. Manage History Constraints (The "N Exams" Rule)
// --------------------------------------------------------
export const getForbiddenPairs = (
    history: ExamRecord[], 
    retentionLimit: number
): Set<string> => {
    const forbidden = new Set<string>();

    // Slice the history to only include the last N exams
    const validHistory = history.slice(-retentionLimit);

    validHistory.forEach(exam => {
        const assignments = exam.assignments;
        
        // Check every pair in this past exam
        for (let i = 0; i < assignments.length; i++) {
            for (let j = i + 1; j < assignments.length; j++) {
                const a1 = assignments[i];
                const a2 = assignments[j];

                // If they were neighbors in this exam, ban them
                if (isNeighbor(a1.point, a2.point)) {
                    // Create a unique key for the pair (order independent)
                    const key = [a1.student.id, a2.student.id].sort().join(':');
                    forbidden.add(key);
                }
            }
        }
    });

    return forbidden;
};

// --------------------------------------------------------
// 2. Helper: Build optimized data structures
// --------------------------------------------------------

// Pre-compute forbidden pairs as a Map for O(1) lookup per student
const buildForbiddenMap = (
    students: Student[],
    forbiddenPairs: Set<string>
): Map<number, Set<number>> => {
    const studentIdToIndex = new Map<string, number>();
    students.forEach((s, i) => studentIdToIndex.set(s.id, i));
    
    const forbiddenMap = new Map<number, Set<number>>();
    students.forEach((_, i) => forbiddenMap.set(i, new Set()));
    
    // Parse forbidden pairs once
    for (const pair of forbiddenPairs) {
        const [id1, id2] = pair.split(':');
        const idx1 = studentIdToIndex.get(id1);
        const idx2 = studentIdToIndex.get(id2);
        if (idx1 !== undefined && idx2 !== undefined) {
            forbiddenMap.get(idx1)!.add(idx2);
            forbiddenMap.get(idx2)!.add(idx1);
        }
    }
    
    return forbiddenMap;
};

// Build seat adjacency graph
const buildSeatGraph = (seats: Point[]): number[][] => {
    const seatGraph: number[][] = seats.map(() => []);
    for (let i = 0; i < seats.length; i++) {
        for (let j = i + 1; j < seats.length; j++) {
            if (isNeighbor(seats[i], seats[j])) {
                seatGraph[i].push(j);
                seatGraph[j].push(i);
            }
        }
    }
    return seatGraph;
};

// --------------------------------------------------------
// 3. DSatur Algorithm (Degree of Saturation)
// --------------------------------------------------------
// DSatur prioritizes vertices with the highest saturation degree
// (number of differently colored adjacent vertices)
export const assignStudentsToSeatsDSatur = (
    seats: Point[],
    students: Student[],
    forbiddenPairs: Set<string>
): Assignment[] => {
    const numSeats = Math.min(seats.length, students.length);
    if (numSeats === 0) return [];
    
    const seatGraph = buildSeatGraph(seats);
    const forbiddenMap = buildForbiddenMap(students, forbiddenPairs);
    
    // Result array indexed by seat
    const result: Assignment[] = new Array(numSeats);
    const seatToStudent: (number | null)[] = new Array(numSeats).fill(null);
    const usedStudents = new Set<number>();
    
    // Saturation degree: count of unique students assigned to adjacent seats
    const saturation: number[] = new Array(numSeats).fill(0);
    // Track which students are adjacent to each seat (for saturation calculation)
    const adjacentStudents: Set<number>[] = seats.map(() => new Set());
    
    // Uncolored seats priority queue (we'll use a simple selection for now)
    const uncolored = new Set<number>();
    for (let i = 0; i < numSeats; i++) uncolored.add(i);
    
    // Select next seat using DSatur heuristic
    const selectNextSeat = (): number => {
        let bestSeat = -1;
        let bestSaturation = -1;
        let bestDegree = -1;
        
        for (const seat of uncolored) {
            const sat = saturation[seat];
            const deg = seatGraph[seat].length;
            
            // Prefer higher saturation, break ties with higher degree
            if (sat > bestSaturation || (sat === bestSaturation && deg > bestDegree)) {
                bestSaturation = sat;
                bestDegree = deg;
                bestSeat = seat;
            }
        }
        
        return bestSeat;
    };
    
    // Find valid students for a seat (no forbidden pairs with neighbors)
    const getValidStudents = (seatIndex: number): number[] => {
        const valid: number[] = [];
        const forbidden = forbiddenMap;
        
        for (let studentIdx = 0; studentIdx < students.length; studentIdx++) {
            if (usedStudents.has(studentIdx)) continue;
            
            let isValid = true;
            const studentForbidden = forbidden.get(studentIdx)!;
            
            // Check all assigned neighbors
            for (const neighborSeat of seatGraph[seatIndex]) {
                const neighborStudent = seatToStudent[neighborSeat];
                if (neighborStudent !== null && studentForbidden.has(neighborStudent)) {
                    isValid = false;
                    break;
                }
            }
            
            if (isValid) valid.push(studentIdx);
        }
        
        return valid;
    };
    
    // Assign students using DSatur ordering
    while (uncolored.size > 0) {
        const seatIndex = selectNextSeat();
        if (seatIndex === -1) break;
        
        uncolored.delete(seatIndex);
        
        const validStudents = getValidStudents(seatIndex);
        
        if (validStudents.length > 0) {
            // Pick the student with fewest remaining valid seats (MRV heuristic)
            const studentIdx = validStudents[0];
            
            seatToStudent[seatIndex] = studentIdx;
            usedStudents.add(studentIdx);
            result[seatIndex] = {
                student: students[studentIdx],
                point: seats[seatIndex],
                hasConflict: false
            };
            
            // Update saturation for uncolored neighbors
            for (const neighborSeat of seatGraph[seatIndex]) {
                if (uncolored.has(neighborSeat)) {
                    if (!adjacentStudents[neighborSeat].has(studentIdx)) {
                        adjacentStudents[neighborSeat].add(studentIdx);
                        saturation[neighborSeat]++;
                    }
                }
            }
        } else {
            // No valid student - pick any remaining with minimum conflicts
            let bestStudent = -1;
            let minConflicts = Infinity;
            
            for (let studentIdx = 0; studentIdx < students.length; studentIdx++) {
                if (usedStudents.has(studentIdx)) continue;
                
                let conflicts = 0;
                const studentForbidden = forbiddenMap.get(studentIdx)!;
                
                for (const neighborSeat of seatGraph[seatIndex]) {
                    const neighborStudent = seatToStudent[neighborSeat];
                    if (neighborStudent !== null && studentForbidden.has(neighborStudent)) {
                        conflicts++;
                    }
                }
                
                if (conflicts < minConflicts) {
                    minConflicts = conflicts;
                    bestStudent = studentIdx;
                }
            }
            
            if (bestStudent >= 0) {
                seatToStudent[seatIndex] = bestStudent;
                usedStudents.add(bestStudent);
                result[seatIndex] = {
                    student: students[bestStudent],
                    point: seats[seatIndex],
                    hasConflict: minConflicts > 0
                };
                
                for (const neighborSeat of seatGraph[seatIndex]) {
                    if (uncolored.has(neighborSeat)) {
                        if (!adjacentStudents[neighborSeat].has(bestStudent)) {
                            adjacentStudents[neighborSeat].add(bestStudent);
                            saturation[neighborSeat]++;
                        }
                    }
                }
            }
        }
    }
    
    return result.filter(Boolean);
};

// --------------------------------------------------------
// 4. Optimized Backtracking with Forward Checking
// --------------------------------------------------------
export const assignStudentsToSeats = (
    seats: Point[], 
    students: Student[], 
    forbiddenPairs: Set<string>
): Assignment[] => {
    const numSeats = Math.min(seats.length, students.length);
    
    if (numSeats === 0) return [];
    
    if (students.length > seats.length) {
        console.error("More students than seats!");
    }

    const seatGraph = buildSeatGraph(seats);
    const forbiddenMap = buildForbiddenMap(students, forbiddenPairs);
    
    // Order seats by degree (most constrained first)
    const seatOrder = Array.from({ length: numSeats }, (_, i) => i)
        .sort((a, b) => seatGraph[b].length - seatGraph[a].length);
    
    // Reverse mapping: original seat index -> position in order
    const seatPosition = new Array(numSeats);
    seatOrder.forEach((seat, pos) => seatPosition[seat] = pos);

    const result: (Assignment | null)[] = new Array(numSeats).fill(null);
    const seatToStudent: (number | null)[] = new Array(numSeats).fill(null);
    const usedStudents = new Set<number>();
    
    // Forward checking: track remaining valid students for each unassigned seat
    const validStudentsForSeat: Set<number>[] = seatOrder.map(() => {
        const set = new Set<number>();
        for (let i = 0; i < students.length; i++) set.add(i);
        return set;
    });
    
    // Check if student can be placed at seat without conflicts
    const canPlace = (seatIndex: number, studentIdx: number): boolean => {
        const studentForbidden = forbiddenMap.get(studentIdx)!;
        for (const neighbor of seatGraph[seatIndex]) {
            const neighborStudent = seatToStudent[neighbor];
            if (neighborStudent !== null && studentForbidden.has(neighborStudent)) {
                return false;
            }
        }
        return true;
    };
    
    // Backtracking with forward checking
    const backtrack = (orderPos: number): boolean => {
        if (orderPos >= numSeats) return true;
        
        const seatIndex = seatOrder[orderPos];
        const candidates = [...validStudentsForSeat[orderPos]].filter(s => !usedStudents.has(s));
        
        // Sort candidates by most constrained (fewest remaining options in other seats)
        for (const studentIdx of candidates) {
            if (!canPlace(seatIndex, studentIdx)) continue;
            
            // Place student
            seatToStudent[seatIndex] = studentIdx;
            usedStudents.add(studentIdx);
            result[seatIndex] = {
                student: students[studentIdx],
                point: seats[seatIndex],
                hasConflict: false
            };
            
            // Forward check: remove invalid options from future seats
            const removedFromSeats: Map<number, number[]> = new Map();
            let domainWipeout = false;
            
            for (const neighborSeat of seatGraph[seatIndex]) {
                const neighborPos = seatPosition[neighborSeat];
                if (neighborPos > orderPos) {
                    const removed: number[] = [];
                    const studentForbidden = forbiddenMap.get(studentIdx)!;
                    
                    for (const otherStudent of validStudentsForSeat[neighborPos]) {
                        if (studentForbidden.has(otherStudent)) {
                            removed.push(otherStudent);
                        }
                    }
                    
                    removed.forEach(s => validStudentsForSeat[neighborPos].delete(s));
                    removedFromSeats.set(neighborPos, removed);
                    
                    // Check for domain wipeout
                    const remaining = [...validStudentsForSeat[neighborPos]].filter(s => !usedStudents.has(s) && s !== studentIdx);
                    if (remaining.length === 0 && neighborPos < numSeats) {
                        domainWipeout = true;
                    }
                }
            }
            
            // Also remove this student from all future seats
            for (let pos = orderPos + 1; pos < numSeats; pos++) {
                validStudentsForSeat[pos].delete(studentIdx);
            }
            
            if (!domainWipeout && backtrack(orderPos + 1)) {
                return true;
            }
            
            // Undo
            seatToStudent[seatIndex] = null;
            usedStudents.delete(studentIdx);
            result[seatIndex] = null;
            
            // Restore removed options
            for (const [pos, removed] of removedFromSeats) {
                removed.forEach(s => validStudentsForSeat[pos].add(s));
            }
            for (let pos = orderPos + 1; pos < numSeats; pos++) {
                validStudentsForSeat[pos].add(studentIdx);
            }
        }
        
        return false;
    };

    // Try backtracking first
    if (backtrack(0)) {
        return result.filter((r): r is Assignment => r !== null);
    }
    
    // Fallback to DSatur if backtracking fails
    return assignStudentsToSeatsDSatur(seats, students, forbiddenPairs);
};