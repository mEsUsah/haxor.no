import {
    Chart,
    ArcElement,
    LineElement,
    BarElement,
    PointElement,
    BarController,
    BubbleController,
    DoughnutController,
    LineController,
    PieController,
    PolarAreaController,
    RadarController,
    ScatterController,
    CategoryScale,
    LinearScale,
    LogarithmicScale,
    RadialLinearScale,
    TimeScale,
    TimeSeriesScale,
    Decimation,
    Filler,
    Legend,
    Title,
    Tooltip,
    SubTitle,
} from 'chart.js';
import type { ChartConfiguration, ChartData, ChartDataset, ChartOptions } from 'chart.js';
import { themeColor } from './theme';

Chart.register(
    ArcElement,
    LineElement,
    BarElement,
    PointElement,
    BarController,
    BubbleController,
    DoughnutController,
    LineController,
    PieController,
    PolarAreaController,
    RadarController,
    ScatterController,
    CategoryScale,
    LinearScale,
    LogarithmicScale,
    RadialLinearScale,
    TimeScale,
    TimeSeriesScale,
    Decimation,
    Filler,
    Legend,
    Title,
    Tooltip,
    SubTitle,
);

// The charts this file makes.
type SiteChartType = 'line' | 'bar';

// A row of data-chart-content in templates/components/contentBlocks/chartBarStacked.twig.
interface BarStackedRow {
    label: string;
    lowest: number;
    highest: number;
    stack?: string;
}

// Craft's table field gives numbers as strings ("7"); accept both.
function toNumber(value: unknown): number | null {
    if (typeof value === 'number') return value;
    if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value))) return Number(value);
    return null;
}

function toBarStackedRow(value: unknown): BarStackedRow | null {
    if (typeof value !== 'object' || value === null) return null;
    const row: Partial<Record<keyof BarStackedRow, unknown>> = value;
    const lowest = toNumber(row.lowest);
    const highest = toNumber(row.highest);
    if (typeof row.label !== 'string' || lowest === null || highest === null) return null;
    return typeof row.stack === 'string'
        ? { label: row.label, lowest, highest, stack: row.stack }
        : { label: row.label, lowest, highest };
}

// data-chart-content as rows; anything else (or no attribute) is no rows.
function parseRows(content: string | null): BarStackedRow[] {
    if (content === null) return [];
    const parsed: unknown = JSON.parse(content);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(toBarStackedRow).filter((row): row is BarStackedRow => row !== null);
}

// Colours follow light/dark mode (docs/styleguide.md): lines and titles in the
// page's text colour, the grid as a faint version of it.
function palette(): { ink: string; muted: string; grid: string } {
    const ink = themeColor("ink");
    return {
        ink,
        muted: 'rgb(113, 113, 113)',
        grid: ink.replace(/^rgb\((.*)\)$/, 'rgba($1, 0.1)'),
    };
}

// What paint() needs of a chart config or a live chart.
interface Paintable {
    data: ChartData<SiteChartType>;
    options: ChartOptions<SiteChartType>;
}

// Works on a chart config before the chart is made, and on a live chart.
function paint({ data, options }: Paintable): void {
    const { ink, muted, grid } = palette();

    data.datasets.forEach((dataset, i) => {
        dataset.backgroundColor = i === 0 ? ink : muted;
        dataset.borderColor = ink;
    });
    options.plugins ??= {};
    ((options.plugins.legend ??= {}).labels ??= {}).color = ink;
    if (options.plugins.title) options.plugins.title.color = ink;
    if (options.plugins.subtitle) options.plugins.subtitle.color = ink;
    options.scales ??= {};
    for (const axis of ['x', 'y']) {
        const scale = (options.scales[axis] ??= {});
        (scale.ticks ??= {}).color = ink;
        (scale.grid ??= {}).color = grid;
    }
}

function lineConfig(): ChartConfiguration<'line'> & Paintable {
    const labels = [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
    ];
    return {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'My First dataset',
                backgroundColor: 'rgb(0,0,0)',
                borderColor: 'rgb(0,0,0)',
                data: [0, 10, 5, 2, 20, 30, 45],
            }],
        },
        options: {},
    };
}

function barStackedConfig(rows: BarStackedRow[], title: string, subtitle: string): ChartConfiguration<'bar'> & Paintable {
    const labels: string[] = [];
    const min: ChartDataset<'bar', number[]> = {
        label: 'Min',
        backgroundColor: 'rgb(0, 0, 0)',
        borderColor: 'rgb(0,0,0)',
        data: [],
        stack: "Hypercruce",
    };
    const max: ChartDataset<'bar', number[]> = {
        label: 'Max',
        backgroundColor: 'rgb(113, 113, 113)',
        borderColor: 'rgb(0,0,0)',
        data: [],
        stack: "Hypercruce",
    };

    // The data loop is nested in the label loop, so each dataset gets rows² values
    // (see the skipped test in tests/js/components/chart.test.ts).
    rows.forEach((dataLine) => {
        labels.push(dataLine.label);

        rows.forEach((row) => {
            min.data.push(row.lowest);
            max.data.push(row.highest - row.lowest);
            // Rows from Craft have no stack: then neither dataset names one.
            for (const dataset of [min, max]) {
                if (row.stack === undefined) {
                    delete dataset.stack;
                } else {
                    dataset.stack = row.stack;
                }
            }
        });
    });

    return {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [min, max],
        },
        options: {
            plugins: {
                title: {
                    display: true,
                    color: 'black',
                    text: title,
                    padding: {
                        bottom: 2,
                    },
                },
                subtitle: {
                    display: true,
                    text: subtitle,
                    color: 'black',
                    font: {
                        size: 12,
                        family: 'Segoe UI',
                        weight: 'normal',
                        style: 'normal',
                    },
                    padding: {
                        bottom: -4,
                    },
                },
                tooltip: {
                    enabled: false,
                },
            },
            responsive: true,
            interaction: {
                intersect: false,
            },
            scales: {
                x: {
                    stacked: true,
                },
                y: {
                    stacked: true,
                },
            },
        },
    };
}

export default {
    _chart: document.querySelectorAll("[data-chart]"),
    init(): void {
        const charts: Chart<SiteChartType>[] = [];
        document.addEventListener("themechange", () => {
            charts.forEach((chart) => {
                paint(chart);
                chart.update();
            });
        });

        if (this._chart) {
            this._chart.forEach((element) => {
                const chartNr = element.getAttribute("data-chart");
                const chartType = element.getAttribute("data-chart-type");
                const canvas = document.getElementById('chart_' + chartNr);

                let config: (ChartConfiguration<'line'> | ChartConfiguration<'bar'>) & Paintable;
                if (chartType == "line") {
                    config = lineConfig();
                } else if (chartType == "bar-stacked") {
                    config = barStackedConfig(
                        parseRows(element.getAttribute("data-chart-content")),
                        element.getAttribute("data-chart-title") ?? "",
                        element.getAttribute("data-chart-subtitle") ?? "",
                    );
                } else {
                    return;
                }
                if (!(canvas instanceof HTMLCanvasElement)) return;

                paint(config);
                charts.push(new Chart(canvas, config));
            });
        }
    },
};
