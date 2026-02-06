import { Point } from '../../pkg/p_dispersion';
import type { Assignment } from '../utils/graphColoring';

interface SeatingVisualizationProps {
    rows: number;
    cols: number;
    assignments: Assignment[];
}

export const SeatingVisualization = ({ rows, cols, assignments }: SeatingVisualizationProps) => {
    const cellSize = 60;
    const gap = 5;
    
    // Create a map for quick lookup
    const assignmentMap = new Map(
        assignments.map(a => [`${a.point.x},${a.point.y}`, { name: a.student.name, hasConflict: a.hasConflict }])
    );

    return (
        <div style={{ 
            display: 'inline-block', 
            padding: '20px', 
            background: '#1a1a1a',
            borderRadius: '8px',
            marginTop: '1rem'
        }}>
            <div style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
                gap: `${gap}px`,
            }}>
                {Array.from({ length: rows * cols }, (_, i) => {
                    const row = Math.floor(i / cols);
                    const col = i % cols;
                    const key = `${row},${col}`;
                    const studentData = assignmentMap.get(key);
                    const isOccupied = !!studentData;
                    const hasConflict = studentData?.hasConflict || false;

                    return (
                        <div
                            key={i}
                            style={{
                                width: `${cellSize}px`,
                                height: `${cellSize}px`,
                                background: isOccupied ? (hasConflict ? '#f44336' : '#4CAF50') : '#333',
                                border: isOccupied ? (hasConflict ? '2px solid #e53935' : '2px solid #66BB6A') : '1px solid #555',
                                borderRadius: '4px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '11px',
                                fontWeight: isOccupied ? 'bold' : 'normal',
                                color: isOccupied ? '#fff' : '#666',
                                transition: 'all 0.3s ease',
                                cursor: isOccupied ? 'pointer' : 'default',
                            }}
                            title={isOccupied ? `${studentData.name} at (${row}, ${col})${hasConflict ? ' - CONFLICT!' : ''}` : `Empty (${row}, ${col})`}
                        >
                            {isOccupied ? studentData.name : `${row},${col}`}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
