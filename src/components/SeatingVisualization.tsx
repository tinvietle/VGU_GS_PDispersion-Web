import { useState } from 'react';
import type { Assignment } from '../utils/graphColoring';
import { exportCSV, exportPNG, exportPDF } from '../utils/exportUtils';

interface SeatingVisualizationProps {
    rows: number;
    cols: number;
    assignments: Assignment[];
    examId: number;
}

export const SeatingVisualization = ({ rows, cols, assignments, examId }: SeatingVisualizationProps) => {
    const cellSize = 60;
    const gap = 5;
    const [exporting, setExporting] = useState<string | null>(null);

    // Create a map for quick lookup
    const assignmentMap = new Map(
        assignments.map(a => [`${a.point.x},${a.point.y}`, { name: a.student.name, hasConflict: a.hasConflict }])
    );

    const handleExport = async (type: 'csv' | 'png' | 'pdf') => {
        setExporting(type);
        try {
            if (type === 'csv') exportCSV(assignments, examId);
            else if (type === 'png') await exportPNG('seating-grid', examId);
            else await exportPDF('seating-grid', examId);
        } finally {
            setExporting(null);
        }
    };

    return (
        <div>
            {/* Capturable seating grid */}
            <div
                id="seating-grid"
                style={{
                    display: 'inline-block',
                    padding: '20px',
                    background: '#1a1a1a',
                    borderRadius: '8px',
                    marginTop: '1rem',
                }}
            >
                <p style={{ margin: '0 0 12px', color: '#aaa', fontSize: '0.85em' }}>
                    Exam {examId} — {assignments.length} student{assignments.length !== 1 ? 's' : ''} seated
                </p>
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
                        gap: `${gap}px`,
                    }}
                >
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
                                    border: isOccupied
                                        ? (hasConflict ? '2px solid #e53935' : '2px solid #66BB6A')
                                        : '1px solid #555',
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
                                title={
                                    isOccupied
                                        ? `${studentData.name} at (${row}, ${col})${hasConflict ? ' - CONFLICT!' : ''}`
                                        : `Empty (${row}, ${col})`
                                }
                            >
                                {isOccupied ? studentData.name : `${row},${col}`}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Export toolbar */}
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', marginTop: '1rem', flexWrap: 'wrap' }}>
                <span style={{ alignSelf: 'center', color: '#9ca3af', fontSize: '0.9em' }}>Export:</span>
                {(['csv', 'png', 'pdf'] as const).map(type => (
                    <button
                        key={type}
                        onClick={() => handleExport(type)}
                        disabled={exporting !== null}
                        style={{
                            background: type === 'csv' ? '#0d9488' : type === 'png' ? '#7c3aed' : '#dc2626',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '0.4rem 1rem',
                            cursor: exporting ? 'not-allowed' : 'pointer',
                            fontWeight: 600,
                            opacity: exporting && exporting !== type ? 0.5 : 1,
                            fontSize: '0.9em',
                        }}
                    >
                        {exporting === type ? '⏳ Exporting…' : type.toUpperCase()}
                    </button>
                ))}
            </div>
        </div>
    );
};
