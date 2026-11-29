// Generated from canonical TypeScript by npm run types:sync; do not edit.
export type MotionState = {
    status: 'idle';
    position: number;
    velocity: 0;
    target: number;
} | {
    status: 'springing';
    position: number;
    velocity: number;
    target: number;
} | {
    status: 'dragging';
    position: number;
    velocity: number;
    target: number;
    pointerId: number;
    lastTime: number;
};
export declare function idleMotion(position: number): MotionState;
export declare function retargetMotion(state: MotionState, target: number, reduced?: boolean): MotionState;
export declare function advanceMotion(state: MotionState, dt: number, omega?: number): MotionState;
export declare function beginMotionDrag(state: MotionState, pointerId: number, time: number): MotionState;
export declare function moveMotionDrag(state: MotionState, pointerId: number, position: number, time: number, max: number): MotionState;
export declare function releaseMotionDrag(state: MotionState, pointerId: number, time: number, max: number, reduced?: boolean): {
    state: MotionState;
    open: boolean;
} | null;
