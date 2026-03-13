type TrimMarkLine = {
	x1: number,
	y1: number,
	x2: number,
	y2: number,
};

export type TrimMarksOptions = {
	scale: number,
	pageRows: number,
	pageColumns: number,
	pageBleed: number,
	pageWidth: number,
	pageHeight: number,
};
  
const TRIM_MARKS_SIZE = 20; // 0.06 inches
  
export const useOutputTrimMarksHandler = (options: TrimMarksOptions) => {
	const trimMarkSize = TRIM_MARKS_SIZE;
	const STROKE_WIDTH_LINE = 4;
	const STROKE_WIDTH_LINE_SUR_PLUS = STROKE_WIDTH_LINE - 1;
	const widthTrimMarks = options.pageWidth + trimMarkSize;
	const heightTrimMarks = options.pageHeight + trimMarkSize;
	const margin = (widthTrimMarks - options.pageWidth) / 2;
	const lengthLine = options.pageBleed > 0 ? (trimMarkSize / 2) : (trimMarkSize * 2);

	const get4CornersPaperTrimMarkLines = () => {
		let lines: TrimMarkLine[] = [];
		const getTopLeftLines = () => {
			const verticalLine = {
				x1: margin + options.pageBleed - STROKE_WIDTH_LINE_SUR_PLUS,
				x2: margin + options.pageBleed - STROKE_WIDTH_LINE_SUR_PLUS,
				y1: 0,
				y2: lengthLine,
			};
			const horizontalLine = {
				x1: 0,
				x2: lengthLine,
				y1: margin + options.pageBleed - STROKE_WIDTH_LINE_SUR_PLUS,
				y2: margin + options.pageBleed - STROKE_WIDTH_LINE_SUR_PLUS,
			};
			lines = lines.concat([verticalLine, horizontalLine]);
		};

		const getTopRightLines = () => {
			const verticalLine = {
				x1: (options.pageWidth + margin + STROKE_WIDTH_LINE_SUR_PLUS) - options.pageBleed,
				x2: (options.pageWidth + margin + STROKE_WIDTH_LINE_SUR_PLUS) - options.pageBleed,
				y1: 0,
				y2: lengthLine,
			};
			const horizontalLine = {
				x1: widthTrimMarks,
				x2: widthTrimMarks - lengthLine,
				y1: margin + options.pageBleed - STROKE_WIDTH_LINE_SUR_PLUS,
				y2: margin + options.pageBleed - STROKE_WIDTH_LINE_SUR_PLUS,
			};
			lines = lines.concat([verticalLine, horizontalLine]);
		};

		const getBottomLeftLines = () => {
			const verticalLine = {
				x1: (margin + options.pageBleed) - STROKE_WIDTH_LINE_SUR_PLUS,
				x2: (margin + options.pageBleed) - STROKE_WIDTH_LINE_SUR_PLUS,
				y1: heightTrimMarks,
				y2: heightTrimMarks - lengthLine,
			};
			const horizontalLine = {
				x1: 0,
				x2: lengthLine,
				y1: heightTrimMarks - margin - options.pageBleed + STROKE_WIDTH_LINE_SUR_PLUS,
				y2: heightTrimMarks - margin - options.pageBleed + STROKE_WIDTH_LINE_SUR_PLUS,
			};
			lines = lines.concat([verticalLine, horizontalLine]);
		};

		const getBottomRightLines = () => {
			const verticalLine = {
				x1: (options.pageWidth + margin + STROKE_WIDTH_LINE_SUR_PLUS) - options.pageBleed,
				x2: (options.pageWidth + margin + STROKE_WIDTH_LINE_SUR_PLUS) - options.pageBleed,
				y1: heightTrimMarks,
				y2: heightTrimMarks - lengthLine,
			};
			const horizontalLine = {
				x1: widthTrimMarks,
				x2: widthTrimMarks - lengthLine,
				y1: heightTrimMarks - margin - options.pageBleed + STROKE_WIDTH_LINE_SUR_PLUS,
				y2: heightTrimMarks - margin - options.pageBleed + STROKE_WIDTH_LINE_SUR_PLUS,
			};
			lines = lines.concat([verticalLine, horizontalLine]);
		};

		getTopLeftLines();
		getTopRightLines();
		getBottomLeftLines();
		getBottomRightLines();

    return lines;
	};

	const getPageColumnsTrimMarks = () => {
		let lines: TrimMarkLine[] = [];
		const getTopBetweenColumnLines = (leftSection: number) => {
			const verticalLine = {
				x1: leftSection + margin,
				x2: leftSection + margin,
				y1: 0,
				y2: lengthLine,
			};
			lines = lines.concat([verticalLine]);
		};

		const getBottomBetweenColumnLines = (leftSection: number) => {
			const verticalLine = {
				x1: (leftSection + margin),
				x2: (leftSection + margin),
				y1: heightTrimMarks,
				y2: heightTrimMarks - lengthLine,
			};
			lines = lines.concat([verticalLine]);
		};

		const sectionWidth = (options.pageWidth - (options.pageBleed * 2)) / options.pageColumns;
		for (let col = 1; col < options.pageColumns; col++) {
			const left = options.pageBleed + (sectionWidth * col);
			getTopBetweenColumnLines(left);
			getBottomBetweenColumnLines(left);
		}
    return lines;
	};

	const getPageRowsTrimMarks = () => {
		let lines: TrimMarkLine[] = [];
		const getLeftBetweenRowLines = (topSection: number) => {
			const horizontalLine = {
				x1: 0,
				x2: lengthLine,
				y1: topSection + margin,
				y2: topSection + margin,
			};
			lines = lines.concat([horizontalLine]);
		};

		const getRightBetweenRowLines = (topSection: number) => {
			const horizontalLine = {
				x1: widthTrimMarks,
				x2: (widthTrimMarks - lengthLine),
				y1: topSection + margin,
				y2: topSection + margin,
			};
			lines = lines.concat([horizontalLine]);
		};

		const sectionHeight = (options.pageHeight - (options.pageBleed * 2)) / options.pageRows;
		for (let row = 1; row < options.pageRows; row++) {
			const topSection = options.pageBleed + (sectionHeight * row);
			getLeftBetweenRowLines(topSection);
			getRightBetweenRowLines(topSection);
		}

    return lines;
	};

  return {
    widthTrimMarks,
    heightTrimMarks,
    margin,
    TRIM_MARKS_SIZE,

    get4CornersPaperTrimMarkLines,
    getPageColumnsTrimMarks,
    getPageRowsTrimMarks,
  }
};