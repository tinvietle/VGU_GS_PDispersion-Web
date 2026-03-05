import { useEffect, useState } from 'react'
import './App.css'
import init, { Point, solve_p_dispersion } from '../pkg/p_dispersion'
import { assignStudentsToSeats, getForbiddenPairs, type Student, type ExamRecord, type Assignment } from './utils/graphColoring'
import { SeatingVisualization } from './components/SeatingVisualization'
import { CsvImport } from './components/CsvImport'

// Default roster used when no CSV is loaded
const DEFAULT_SEAT_COUNT = 12;
const generateClassRoster = (count: number): Student[] =>
    Array.from({ length: count }, (_, i) => ({
        id: String(i + 1),
        name: `Student ${i + 1}`
    }));

function App() {
    // Configuration State
    const [historyLimit, setHistoryLimit] = useState(3);
    const [rows, setRows] = useState(5);
    const [cols, setCols] = useState(5);

    // Roster — replaced by CSV upload
    const [classRoster, setClassRoster] = useState<Student[]>(generateClassRoster(DEFAULT_SEAT_COUNT));

    // Seat count driven by roster size, capped to available seats
    const seatCount = Math.min(classRoster.length, rows * cols);

    // App State
    const [status, setStatus] = useState('Click "Run New Exam Assignment" to start.');
    const [history, setHistory] = useState<ExamRecord[]>([]);
    const [currentAssignments, setCurrentAssignments] = useState<Assignment[]>([]);
    const [examCounter, setExamCounter] = useState(1);

    const generatePoints = () => Array.from({ length: rows * cols }, (_, i) =>
        new Point(Math.floor(i / cols), i % cols)
    );

    const runGraphColoringExam = () => {
        setStatus('Running exam assignment…');

        const allPoints = generatePoints();
        const optimalSeats = Array.from(solve_p_dispersion(allPoints, seatCount)).map(i => allPoints[i]);
        const assignment = assignStudentsToSeats(optimalSeats, classRoster, getForbiddenPairs(history, historyLimit));

        const conflictCount = assignment.filter(a => a.hasConflict).length;

        setHistory([...history, { id: examCounter, assignments: assignment }]);
        setCurrentAssignments(assignment);

        if (conflictCount > 0) {
            setStatus(`⚠ Exam ${examCounter} assigned with ${conflictCount} conflict(s)!`);
        } else {
            setStatus(`✓ Exam ${examCounter} assigned successfully!`);
        }

        setExamCounter(examCounter + 1);
    };

    useEffect(() => { init(); }, []);

    return (
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '2rem', fontFamily: 'system-ui, sans-serif' }}>
            <h1 style={{ textAlign: 'center', marginBottom: '0.25rem' }}>🎓 Exam Seating Allocation</h1>
            <p style={{ textAlign: 'center', color: '#9ca3af', marginTop: 0, marginBottom: '2rem' }}>
                P-Dispersion · Graph Coloring · CSV Import/Export
            </p>

            {/* ── Student Roster ───────────────────────────────── */}
            <CsvImport
                onStudentsLoaded={setClassRoster}
                studentCount={classRoster.length}
            />

            {/* ── Grid Configuration ───────────────────────────── */}
            <div style={cardStyle}>
                <h2 style={{ marginTop: 0 }}>⚙ Configuration</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1rem' }}>
                    {[
                        { id: 'rows', label: 'Rows', min: 1, max: 20, value: rows, set: setRows },
                        { id: 'cols', label: 'Columns', min: 1, max: 20, value: cols, set: setCols },
                        { id: 'history', label: 'History Limit', min: 0, max: 10, value: historyLimit, set: setHistoryLimit },
                    ].map(({ id, label, min, max, value, set }) => (
                        <div key={id} style={{ textAlign: 'left' }}>
                            <label htmlFor={id} style={{ display: 'block', marginBottom: 4, fontSize: '0.85em', color: '#9ca3af' }}>
                                {label}
                            </label>
                            <input
                                id={id}
                                type="number"
                                min={min}
                                max={max}
                                value={value}
                                onChange={e => set(Number(e.target.value))}
                                style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: '1px solid #3b3b5c', background: '#12121f', color: '#fff', fontSize: '1em' }}
                            />
                        </div>
                    ))}
                    <div style={{ textAlign: 'left' }}>
                        <label style={{ display: 'block', marginBottom: 4, fontSize: '0.85em', color: '#9ca3af' }}>
                            Seats to Use
                        </label>
                        <div style={{ padding: '6px 8px', borderRadius: 6, background: '#12121f', border: '1px solid #3b3b5c', color: '#86efac', fontWeight: 700 }}>
                            {seatCount} / {rows * cols}
                        </div>
                    </div>
                </div>
                <p style={{ marginBottom: 0, marginTop: '0.75rem', fontSize: '0.85em', color: '#9ca3af' }}>
                    Students: <strong style={{ color: '#fff' }}>{classRoster.length}</strong> &nbsp;·&nbsp;
                    Grid: <strong style={{ color: '#fff' }}>{rows}×{cols}</strong> ({rows * cols} cells) &nbsp;·&nbsp;
                    Seats assigned: <strong style={{ color: '#fff' }}>{seatCount}</strong>
                </p>
            </div>

            {/* ── Assignment ───────────────────────────────────── */}
            <div style={cardStyle}>
                <h2 style={{ marginTop: 0 }}>🧩 Graph Coloring Assignment</h2>
                <p style={{ color: '#9ca3af', marginTop: 0 }}><strong style={{ color: '#fff' }}>Status:</strong> {status}</p>
                <button
                    onClick={runGraphColoringExam}
                    style={{ background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, padding: '0.6rem 1.4rem', cursor: 'pointer', fontWeight: 700, fontSize: '1em', marginBottom: '1.5rem' }}
                >
                    ▶ Run New Exam Assignment
                </button>

                {!!currentAssignments.length && (
                    <>
                        <SeatingVisualization
                            rows={rows}
                            cols={cols}
                            assignments={currentAssignments}
                            examId={examCounter - 1}
                        />

                        <details style={{ marginTop: '1rem', textAlign: 'left' }}>
                            <summary style={{ cursor: 'pointer', color: '#9ca3af', fontSize: '0.9em' }}>
                                Current assignment list ({currentAssignments.length} students)
                            </summary>
                            <ul style={{ marginTop: '0.5rem', paddingLeft: '1.2rem' }}>
                                {currentAssignments.map((a, i) => (
                                    <li key={i} style={{ color: a.hasConflict ? '#f87171' : '#d1d5db', fontSize: '0.88em' }}>
                                        {a.student.name} → row {a.point.x}, col {a.point.y}
                                        {a.hasConflict ? ' ⚠️ conflict' : ''}
                                    </li>
                                ))}
                            </ul>
                        </details>
                    </>
                )}

                {!!history.length && (
                    <details style={{ marginTop: '1rem', textAlign: 'left' }}>
                        <summary style={{ cursor: 'pointer', color: '#9ca3af', fontSize: '0.9em' }}>
                            Exam history ({history.length})
                        </summary>
                        <ul style={{ marginTop: '0.5rem', paddingLeft: '1.2rem' }}>
                            {history.map(e => (
                                <li key={e.id} style={{ fontSize: '0.88em', color: '#d1d5db' }}>
                                    <strong>Exam {e.id}:</strong> {e.assignments.length} students
                                </li>
                            ))}
                        </ul>
                    </details>
                )}
            </div>
        </div>
    );
}

const cardStyle: React.CSSProperties = {
    background: '#1e1e2e',
    border: '1px solid #3b3b5c',
    borderRadius: '10px',
    padding: '1.5rem',
    marginBottom: '1rem',
};

export default App
