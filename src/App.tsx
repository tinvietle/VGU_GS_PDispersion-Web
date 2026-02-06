import { useEffect, useState, useMemo } from 'react'
import reactLogo from './assets/react.svg'
import './App.css'
import init, { Point, solve_p_dispersion } from '../pkg/p_dispersion'
import { assignStudentsToSeats, getForbiddenPairs, type Student, type ExamRecord, type Assignment } from './utils/graphColoring'
import { SeatingVisualization } from './components/SeatingVisualization'

const generateClassRoster = (count: number): Student[] => 
    Array.from({ length: count }, (_, i) => ({
        id: String(i + 1),
        name: `Student ${i + 1}`
    }));

function App() {
    // Configuration State
    const [historyLimit, setHistoryLimit] = useState(3);
    const [seatCount, setSeatCount] = useState(12);
    const [rows, setRows] = useState(5);
    const [cols, setCols] = useState(5);

    // App State
    const [result, setResult] = useState("Click me!");
    const [status, setStatus] = useState("Initializing...");
    const [history, setHistory] = useState<ExamRecord[]>([]);
    const [currentAssignments, setCurrentAssignments] = useState<Assignment[]>([]);
    const [examCounter, setExamCounter] = useState(1);

    const classRoster = useMemo(() => generateClassRoster(seatCount), [seatCount]);
    
    const generatePoints = () => Array.from({ length: rows * cols }, (_, i) => 
        new Point(Math.floor(i / cols), i % cols)
    );

    const solve_problem = () => {
        setResult(`P-Dispersion for ${rows}x${cols} choosing ${seatCount} seats: ${solve_p_dispersion(generatePoints(), seatCount).join(', ')}`);
    };

    const runGraphColoringExam = () => {
        setStatus("Running exam assignment...");
        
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
        <>
            <div>
                <a href="https://react.dev" target="_blank">
                    <img src={reactLogo} className="logo react" alt="React logo" />
                </a>
            </div>
            <h1>Student Exam Seating with Graph Coloring</h1>
            
            <div className="card">
                <h2>Configuration</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', maxWidth: '600px', margin: '0 auto' }}>
                    <div style={{ textAlign: 'left' }}>
                        <label htmlFor="rows">Rows: </label>
                        <input id="rows" type="number" min="1" max="20" value={rows} onChange={(e) => setRows(Number(e.target.value))} style={{ width: '80px', padding: '4px' }} />
                    </div>
                    <div style={{ textAlign: 'left' }}>
                        <label htmlFor="cols">Columns: </label>
                        <input id="cols" type="number" min="1" max="20" value={cols} onChange={(e) => setCols(Number(e.target.value))} style={{ width: '80px', padding: '4px' }} />
                    </div>
                    <div style={{ textAlign: 'left' }}>
                        <label htmlFor="seats">Seat Count: </label>
                        <input id="seats" type="number" min="1" max={rows * cols} value={seatCount} onChange={(e) => setSeatCount(Number(e.target.value))} style={{ width: '80px', padding: '4px' }} />
                    </div>
                    <div style={{ textAlign: 'left' }}>
                        <label htmlFor="history">History Limit: </label>
                        <input id="history" type="number" min="0" max="10" value={historyLimit} onChange={(e) => setHistoryLimit(Number(e.target.value))} style={{ width: '80px', padding: '4px' }} />
                    </div>
                </div>
            </div>

            <div className="card">
                <h2>P-Dispersion Test</h2>
                <button onClick={() => solve_problem()}>
                    {result}
                </button>
            </div>

            <div className="card">
                <h2>Graph Coloring Assignment</h2>
                <p><strong>Status:</strong> {status}</p>
                <p>Students: {classRoster.length} | Seats: {seatCount} | History: {historyLimit} exams</p>
                <button onClick={runGraphColoringExam} style={{ marginBottom: '1rem' }}>Run New Exam Assignment</button>

                {!!currentAssignments.length && (
                    <>
                        <SeatingVisualization rows={rows} cols={cols} assignments={currentAssignments} />
                        <div style={{ textAlign: 'left', marginTop: '1rem' }}>
                            <h3>Current Assignment:</h3>
                            <ul>{currentAssignments.map((a, i) => <li key={i} style={{ color: a.hasConflict ? '#f44336' : 'inherit' }}>{a.student.name} → ({a.point.x}, {a.point.y}){a.hasConflict ? ' ⚠️' : ''}</li>)}</ul>
                        </div>
                    </>
                )}

                {!!history.length && (
                    <div style={{ textAlign: 'left', marginTop: '1rem' }}>
                        <h3>Exam History ({history.length}):</h3>
                        <ul>{history.map(e => <li key={e.id}><strong>Exam {e.id}:</strong> {e.assignments.length} students</li>)}</ul>
                    </div>
                )}
            </div>

            <p className="read-the-docs">
                Click "Run New Exam Assignment" to assign students to optimal seats while respecting historical constraints
            </p>
        </>
    )
}

export default App
