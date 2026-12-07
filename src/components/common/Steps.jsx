import React from "react";
import Icon from "./Icon";
import { getFirstValue } from "../../utils";

const ProgressBar = React.memo(({ activeStep, numSteps, percent, className = "" }) => (
    <div className={`w-full ${className}`}>
        <div className="flex items-center justify-between mb-8 px-2">
            <p className="mini-text text-gray font-500">
                Step <span className="text-dark font-600">{activeStep}</span> of {numSteps}
            </p>
            <span className="mini-text font-600 text-primary bg-light-primary px-8 py-2 rounded-20">
                {percent}% Completed
            </span>
        </div>
        <div className="w-full overflow-hidden" style={{ height: 2, backgroundColor: "#e2e8f0" }}>
            <div
                className="h-full"
                style={{ width: `${percent}%`, backgroundColor: "var(--primary)", transition: "width 0.3s ease" }}
            />
        </div>
    </div>
));
ProgressBar.displayName = "ProgressBar";

const SegmentedBar = React.memo(({ activeStep, numSteps, percent, className = "" }) => (
    <div className={`w-full ${className}`.trim()}>
        <div className="flex items-center gap-6 w-full">
            {Array.from({ length: numSteps }, (_, i) => (
                <div
                    key={i}
                    style={{
                        flex: 1,
                        height: 3,
                        borderRadius: 999,
                        backgroundColor: i < activeStep ? "var(--primary)" : "#e2e8f0",
                        transition: "background-color 0.25s ease",
                    }}
                />
            ))}
        </div>
        <div className="flex items-center justify-between mt-8">
            <p className="mini-text text-gray font-500">
                Step <span className="text-dark font-600">{activeStep}</span> of {numSteps}
            </p>
            <span className="mini-text text-gray font-500">{percent}% completed</span>
        </div>
    </div>
));
SegmentedBar.displayName = "SegmentedBar";

const Steps = React.memo(({
    currentStep = 1,
    steps = [],
    version = "v1",
    className = "",
    showPercent,
    showPercentage,
    percentage,
    onChange,
    onStepClick,
}) => {
    const numSteps = steps.length;
    const activeStep = Math.min(numSteps, Math.max(1, Number(currentStep) || 1));
    const normVersion = String(version).toLowerCase();
    const shouldShowPercent = showPercentage ?? showPercent;
    const isClickable = Boolean(onChange || onStepClick);

    const percent = React.useMemo(
        () =>
            typeof percentage === "number"
                ? Math.min(100, Math.max(0, Math.round(percentage)))
                : numSteps ? Math.round((activeStep / numSteps) * 100) : 0,
        [percentage, numSteps, activeStep]
    );

    const normalizedSteps = React.useMemo(
        () =>
            steps.map((step, index) => ({
                key: typeof step === "object" && step !== null ? getFirstValue(step, ["title", "label"], index) : `${step}-${index}`,
                label: typeof step === "object" && step !== null ? getFirstValue(step, ["title", "label"]) : step,
            })),
        [steps]
    );

    const handleStepClick = React.useCallback(
        (stepNumber) => {
            if (!isClickable) return;
            onChange?.(stepNumber);
            onStepClick?.(stepNumber);
        },
        [isClickable, onChange, onStepClick]
    );

    if (!numSteps) return null;
    if (normVersion.includes("3")) return <SegmentedBar activeStep={activeStep} numSteps={numSteps} percent={percent} className={className} />;
    if (normVersion.includes("2")) return <ProgressBar activeStep={activeStep} numSteps={numSteps} percent={percent} className={className} />;

    return (
        <div className={`w-full ${className}`}>
            {shouldShowPercent && <ProgressBar activeStep={activeStep} numSteps={numSteps} percent={percent} className="mb-16" />}

            <div
                className={`grid-cols-${numSteps <= 12 ? numSteps : 4} items-center w-full relative`}
                style={{ gridTemplateColumns: `repeat(${numSteps}, minmax(0, 1fr))` }}
            >
                {normalizedSteps.map(({ key, label }, index) => {
                    const stepNumber = index + 1;
                    const isCompleted = stepNumber < activeStep;
                    const isCurrent = stepNumber === activeStep;
                    const isActiveOrDone = isCompleted || isCurrent;

                    return (
                        <div
                            key={key}
                            onClick={() => handleStepClick(stepNumber)}
                            className={`relative ${isClickable ? "cursor-pointer" : ""}`}
                        >
                            {index < numSteps - 1 && (
                                <div
                                    className="absolute"
                                    style={{ top: "31%", left: "45%", width: "100%", height: 3, backgroundColor: "#e2e8f0", transform: "translateY(-50%)", zIndex: 0 }}
                                >
                                    <div className="h-full" style={{ width: isCompleted ? "100%" : "0%", backgroundColor: "var(--primary)" }} />
                                </div>
                            )}

                            <div
                                className={`rounded-full icon-lg mx-auto font-600 relative ${isActiveOrDone ? "bg-primary text-white" : "bg-white text-gray"}`}
                                style={{ border: isActiveOrDone ? "none" : "2px solid #cbd5e1", transition: "all 0.25s ease" }}
                            >
                                {isCompleted ? <Icon name="Check" width="14" height="14" stroke="#ffffff" strokeWidth="3" /> : stepNumber}
                            </div>

                            <p className={`mini-text text-center mt-10 line-clamp1 ${isCurrent ? "text-primary font-500" : isCompleted ? "text-dark font-500" : "text-gray font-400"}`}>
                                {label}
                            </p>
                        </div>
                    );
                })}
            </div>
        </div>
    );
});
Steps.displayName = "Steps";

export default Steps;
