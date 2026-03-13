import { ShapeDetectionResult, Coordinate } from '@imports/types';


/**
 * Detects basic shapes from SVG path string using geometric analysis
 * @param {string} pathString - SVG path string
 * @returns {object} - Object containing shape type, confidence, and rotation
 */
export function detectBasicShape(pathString: string): ShapeDetectionResult {
	if (!pathString || typeof pathString !== 'string') {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}

	// Normalize path string - remove extra spaces and convert to uppercase
	const normalizedPath = pathString.trim().replace(/\s+/g, ' ').toUpperCase();
	
	// Detect Circle/Ellipse
	const arcMatch = normalizedPath.match(/A\s*([-\d.eE]+)\s*([-\d.eE]+)/i);
	if (arcMatch) {
		const rx = parseFloat(arcMatch[1]);
		const ry = parseFloat(arcMatch[2]);
		if (isFinite(rx) && isFinite(ry) && Math.abs(rx - ry) / Math.max(rx, ry) < 0.02) {
			return { type: 'Circle', confidence: 0.98, rotation: 0 };
		} else {
			return { type: 'Ellipse', confidence: 0.95, rotation: 0 };
		}
	}
	
	// Extract coordinates from path
	const coordinates = extractCoordinates(normalizedPath);
	
	if (coordinates.length === 0) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}

	// Detect shape based on geometric analysis
	const shapeInfo = analyzeShapeGeometry(normalizedPath, coordinates);
	
	return {
		type: shapeInfo.type,
		confidence: shapeInfo.confidence,
		rotation: shapeInfo.rotation
	};
}

export function detectTextPath(pathString: string) {
	const curveCount = (pathString.match(/C/g) || []).length;
	// Text should have many curves and coordinates
	if (curveCount < 20) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Extract coordinates to check count
	const coordinates = extractCoordinates(pathString);
	if (coordinates.length < 50) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate bounding box and aspect ratio
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	
	// Text is typically much wider than tall (aspect ratio > 1.5)
	if (aspectRatio < 1.5) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Text should have complex shape with many direction changes
	// Calculate the number of significant direction changes
	let directionChanges = 0;
	for (let i = 1; i < coordinates.length - 1; i++) {
		const prev = coordinates[i - 1];
		const curr = coordinates[i];
		const next = coordinates[i + 1];
		
		const v1 = { x: curr.x - prev.x, y: curr.y - prev.y };
		const v2 = { x: next.x - curr.x, y: next.y - curr.y };
		
		const dot = v1.x * v2.x + v1.y * v2.y;
		const mag1 = Math.hypot(v1.x, v1.y);
		const mag2 = Math.hypot(v2.x, v2.y);
		
		if (mag1 > 0.1 && mag2 > 0.1) { // Avoid very small vectors
			const cos = dot / (mag1 * mag2);
			const angle = Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
			
			// Count significant direction changes (> 30 degrees)
			if (angle > 30) {
				directionChanges++;
			}
		}
	}
	
	// Text should have many direction changes
	if (directionChanges < coordinates.length * 0.1) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Additional check: Text should not be too uniform in shape
	// Calculate center and check distance variance
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	const distances = coordinates.map(c => Math.hypot(c.x - centerX, c.y - centerY));
	const avgDistance = distances.reduce((sum, d) => sum + d, 0) / distances.length;
	const distanceVariance = distances.reduce((sum, d) => sum + Math.pow(d - avgDistance, 2), 0) / distances.length;
	
	// Text should have significant variance in distances (irregular shape)
	const normalizedVariance = distanceVariance / (avgDistance * avgDistance);
	if (normalizedVariance < 0.05) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	return { type: 'Text', confidence: 0.9, rotation: 0 };
}

/**
 * Extract coordinates from SVG path
 * @param {string} pathString - Normalized SVG path string
 * @returns {Array} - Array of coordinate objects {x, y}
 */
export function extractCoordinates(pathString: string) {
	const coordinates = [];
	
	// Parse SVG path commands
	const commands = pathString.match(/[MLHVCSQTAZ][^MLHVCSQTAZ]*/g) || [];
	
	let currentX = 0, currentY = 0;
	
	for (const command of commands) {
		const cmd = command[0];
		const params = command.slice(1).trim().match(/[-+]?\d*\.?\d+/g) || [];
		
		switch (cmd) {
			case 'M': // Move to
				if (params.length >= 2) {
					currentX = parseFloat(params[0] || '0');
					currentY = parseFloat(params[1] || '0');
					coordinates.push({ x: currentX, y: currentY });
				}
				break;
				
			case 'L': // Line to
				if (params.length >= 2) {
					currentX = parseFloat(params[0] || '0');
					currentY = parseFloat(params[1] || '0');
					coordinates.push({ x: currentX, y: currentY });
				}
				break;
				
			case 'H': // Horizontal line
				if (params.length >= 1) {
					currentX = parseFloat(params[0] || '0');
					coordinates.push({ x: currentX, y: currentY });
				}
				break;
				
			case 'V': // Vertical line
				if (params.length >= 1) {
					currentY = parseFloat(params[0] || '0');
					coordinates.push({ x: currentX, y: currentY });
				}
				break;
				
			case 'Z': // Close path
				// Don't add duplicate coordinates
				break;
				
			default:
				// For other commands (C, S, Q, T, A), extract the end points
				if (params.length >= 2) {
					const endX = parseFloat(params[params.length - 2]);
					const endY = parseFloat(params[params.length - 1]);
					if (!isNaN(endX) && !isNaN(endY)) {
						currentX = endX;
						currentY = endY;
						coordinates.push({ x: currentX, y: currentY });
					}
				}
		}
	}
	
	// Remove duplicate coordinates (including first and last if they're the same)
	const uniqueCoordinates: Coordinate[] = [];
	for (let i = 0; i < coordinates.length; i++) {
		const coord = coordinates[i];
		const isDuplicate = uniqueCoordinates.some(existing => 
			Math.abs(existing.x - coord.x) < 0.1 && Math.abs(existing.y - coord.y) < 0.1
		);
		
		if (!isDuplicate) {
			uniqueCoordinates.push(coord);
		}
	}
	return uniqueCoordinates;
}

/**
 * Analyze if the shape is a Line
 * @param {string} pathString - Normalized SVG path string
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Line detection result
 */
function analyzeLine(pathString: string, coordinates: Coordinate[]) {
	// Line characteristics:
	// - Exactly 2 points (start and end)
	// - Only M and L commands (no curves)
	// - No close path (Z)
	// - Straight line between two points
	
	if (coordinates.length !== 2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check if path contains only M and L commands (no curves)
	const hasCurves = pathString.includes('C') || pathString.includes('S') || pathString.includes('Q') || pathString.includes('T') || pathString.includes('A');
	if (hasCurves) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check if path is closed (contains Z)
	if (pathString.includes('Z')) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check if we have exactly one M and one L command (or H/V)
	const moveCount = (pathString.match(/M/g) || []).length;
	const lineCount = (pathString.match(/L/g) || []).length;
	const horizontalCount = (pathString.match(/H/g) || []).length;
	const verticalCount = (pathString.match(/V/g) || []).length;
	
	// Should have exactly 1 move command and 1 line command
	if (moveCount !== 1 || (lineCount + horizontalCount + verticalCount) !== 1) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate line length
	const start = coordinates[0];
	const end = coordinates[1];
	const length = Math.hypot(end.x - start.x, end.y - start.y);
	
	// Line should have reasonable length (not too short)
	if (length < 10) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate rotation angle
	const dx = end.x - start.x;
	const dy = end.y - start.y;
	let angle = Math.atan2(dy, dx) * 180 / Math.PI;
	angle = (angle + 360) % 360;
	
	return { type: 'Line', confidence: 0.95, rotation: angle };
}

/**
 * Analyze shape geometry to determine type and rotation
 * @param {string} pathString - Normalized SVG path string
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Shape detection result
 */
function analyzeShapeGeometry(pathString: string, coordinates: Coordinate[]) {
	// Check for Line first (simple straight line)
	const lineResult = analyzeLine(pathString, coordinates);
	if (lineResult.type === 'Line') {
		return lineResult;
	}
	
	// Check for curves first (Circle, RoundedSquare)
	if (pathString.includes('C')) {
		return analyzeCurvedShape(pathString, coordinates);
	}
	
	// Analyze polygon shapes
	return analyzePolygonShape(coordinates, pathString);
}

/**
 * Analyze shapes with curves
 * @param {string} pathString - Normalized SVG path string
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Shape detection result
 */
function analyzeCurvedShape(pathString: string, coordinates: Coordinate[]) {
	// Count curve commands vs line commands
	const curveCount = (pathString.match(/C/g) || []).length;
	const lineCount = (pathString.match(/L/g) || []).length;
	
	// Check for Arch pattern first
	const archResult = analyzeArch(pathString, coordinates);
	if (archResult.type === 'Arch') {
		return archResult;
	}
	
	// Check for Crescent pattern BEFORE Heart
	const crescentResult = analyzeCrescent(pathString, coordinates);
	if (crescentResult.type === 'Crescent') {
		return crescentResult;
	}
	
	// Check for Heart pattern BEFORE Circle
	const heartResult = analyzeHeart(pathString, coordinates);
	if (heartResult.type === 'Heart' || heartResult.type === 'Heart2') {
		return heartResult;
	}
	
	// Check for Bang pattern BEFORE Cloud
	const bangResult = analyzeBang(pathString, coordinates);
	if (bangResult.type === 'Bang') {
		return bangResult;
	}
	
	// Check for Paw-Print pattern BEFORE Cloud
	const pawPrintResult = analyzePawPrint(pathString, coordinates);
	if (pawPrintResult.type === 'Paw-Print') {
		return pawPrintResult;
	}
	
	// Check for Cloud pattern BEFORE Circle
	const cloudResult = analyzeCloud(pathString, coordinates);
	if (cloudResult.type === 'Cloud') {
		return cloudResult;
	}
	
	// Check for RoundSpeechBubble BEFORE Circle
	if (coordinates.length >= 6 && coordinates.length <= 8) {
		const speechBubbleResult = analyzeSpeechBubble(coordinates);
		if (speechBubbleResult.type === 'RoundSpeechBubble') {
			return speechBubbleResult;
		}
	}
	
	// Check for Quatrefoil pattern BEFORE Circle
	const quatrefoilResult = analyzeQuatrefoil(pathString, coordinates);
	if (quatrefoilResult.type === 'Quatrefoil') {
		return quatrefoilResult;
	}
	
	// Circle: mostly curves, few or no lines, but with specific characteristics
	// Check for Circle with more specific criteria
	const circleResult = analyzeCircle(pathString, coordinates);
	if (circleResult.type === 'Circle') {
		return circleResult;
	}
	
	// RoundedSquare/RoundedRectangle: 8 curves, 4 lines, 12 points
	if (curveCount === 8 && lineCount === 4 && coordinates.length === 12) {
		const boundingBox = calculateBoundingBox(coordinates);
		const aspectRatio = boundingBox.width / boundingBox.height;
		if (aspectRatio >= 0.9 && aspectRatio <= 1.1) {
			return { type: 'RoundedSquare', confidence: 0.85, rotation: 0 };
		} else if (aspectRatio >= 0.7 && aspectRatio < 0.9 || aspectRatio > 1.1 && aspectRatio <= 1.4) {
			return { type: 'RoundedRectangle', confidence: 0.85, rotation: 0 };
		}
	}
	
	return { type: 'unknown', confidence: 0, rotation: 0 };
}

/**
 * Analyze if the shape is an Arch
 * @param {string} pathString - Normalized SVG path string
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Arch detection result
 */
function analyzeArch(pathString: string, coordinates: Coordinate[]) {
	// Arch has specific characteristics:
	// - 8-15 points (can have more points for smooth curves)
	// - Mix of curves and lines
	// - Aspect ratio typically < 1 (taller than wide)
	// - Has curved top/bottom and straight sides
	// - NOT a rounded rectangle (Banner)
	
	if (coordinates.length < 8 || coordinates.length > 15) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Count commands
	const curveCount = (pathString.match(/C/g) || []).length;
	const lineCount = (pathString.match(/L/g) || []).length;
	
	// Arch should have both curves and lines
	if (curveCount < 3 || lineCount < 2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate bounding box
	const minX = Math.min(...coordinates.map(c => c.x));
	const maxX = Math.max(...coordinates.map(c => c.x));
	const minY = Math.min(...coordinates.map(c => c.y));
	const maxY = Math.max(...coordinates.map(c => c.y));
	const width = maxX - minX;
	const height = maxY - minY;
	const aspectRatio = width / height;
	
	// Arch typically has aspect ratio < 1 (taller than wide)
	if (aspectRatio > 1.2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Additional check: Arch should NOT be a rounded rectangle (Banner)
	// Banner has curves at all 4 corners, Arch has curves only at top or bottom
	// Check if the shape is more rectangular (Banner) or arched (Arch)
	
	// Find the center
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	// Calculate distances from center to each point
	const distances = coordinates.map(c => Math.hypot(c.x - centerX, c.y - centerY));
	const avgDistance = distances.reduce((sum, d) => sum + d, 0) / distances.length;
	const distanceVariance = distances.reduce((sum, d) => sum + Math.pow(d - avgDistance, 2), 0) / distances.length;
	
	// Banner (rounded rectangle) has more uniform distances from center
	// Arch has more variance in distances (curved parts are further from center)
	const isUniform = distanceVariance / (avgDistance * avgDistance) < 0.1;
	
	// If distances are too uniform, it's likely a Banner, not an Arch
	if (isUniform) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Additional check: Arch should NOT be a Heart
	// Check for Heart characteristics to avoid misclassification

	// 1. Check if it has a tip at the bottom (Heart characteristic)
	const maxDist = Math.max(...distances);
	const tipIndex = distances.indexOf(maxDist);
	const tip = coordinates[tipIndex];
	const maxYPoint = coordinates.reduce((max, c) => c.y > max.y ? c : max, coordinates[0]);
	const hasTipAtBottom = Math.abs(tip.y - maxYPoint.y) < 1e-2;

	// 2. Check if it has sharp angle at tip (Heart characteristic)
	const angles = calculateAngles(coordinates);
	const tipAngle = angles[tipIndex];
	const hasSharpTip = tipAngle < 115;

	// 3. Check for vertical symmetry (Heart characteristic)
	const boundingBox = calculateBoundingBox(coordinates);
	let symmetryCount = 0;
	for (const c of coordinates) {
		const mirror = coordinates.find(p => Math.abs(p.x - (2 * centerX - c.x)) < boundingBox.width * 0.08 && Math.abs(p.y - c.y) < boundingBox.height * 0.08);
		if (mirror) symmetryCount++;
	}
	const hasVerticalSymmetry = symmetryCount >= coordinates.length * 0.7;

	// 4. Check for top lobes (Heart characteristic)
	const lobeCandidates = distances
		.map((d, i) => ({ d, i, y: coordinates[i].y, x: coordinates[i].x }))
		.filter((p, i, arr) => {
			const prev = arr[(i - 1 + arr.length) % arr.length].d;
			const next = arr[(i + 1) % arr.length].d;
			return p.d > prev && p.d > next && p.y < centerY;
		});
	const hasTopLobes = lobeCandidates.length >= 1;

	// Only exclude if all 4 characteristics are present (tip at bottom, sharp tip, vertical symmetry, top lobes)
	if (hasTipAtBottom && hasSharpTip && hasVerticalSymmetry && hasTopLobes) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Determine if it's ArchUp or ArchDown based on the curve direction
	const rotation = calculateArchRotation(coordinates);
	
	return { type: 'Arch', confidence: 0.9, rotation: rotation };
}

/**
 * Calculate rotation of an Arch based on its curve direction
 * @param {Array} coordinates - Array of 8 coordinate objects
 * @returns {number} - Rotation angle in degrees (0 for ArchDown, 180 for ArchUp)
 */
function calculateArchRotation(coordinates: Coordinate[]) {
	if (coordinates.length < 8) {
		return 0;
	}

	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	const sortedByY = [...coordinates].sort((a, b) => a.y - b.y);
	const topPoint = sortedByY[0];
	const bottomPoint = sortedByY[coordinates.length - 1];
	const middleY = (topPoint.y + bottomPoint.y) / 2;
	const topHalf = coordinates.filter(c => c.y < middleY);
	const bottomHalf = coordinates.filter(c => c.y > middleY);
	const avgTopY = topHalf.length > 0 ? topHalf.reduce((sum, c) => sum + c.y, 0) / topHalf.length : middleY;
	const avgBottomY = bottomHalf.length > 0 ? bottomHalf.reduce((sum, c) => sum + c.y, 0) / bottomHalf.length : middleY;
	
	// Calculate distance from center for top and bottom halves
	const topDistanceFromCenter = Math.abs(avgTopY - centerY);
	const bottomDistanceFromCenter = Math.abs(avgBottomY - centerY);
	
	// If bottom half is further from center, it's ArchDown (curve at bottom) = 0°
	// If top half is further from center, it's ArchUp (curve at top) = 180°
	if (bottomDistanceFromCenter > topDistanceFromCenter) {
		return 0; // ArchDown - curve at bottom
	} else {
		return 180; // ArchUp - curve at top
	}
}

/**
 * Analyze if the shape is a Heart
 * @param {string} pathString - Normalized SVG path string
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Heart detection result
 */
function analyzeHeart(pathString: string, coordinates: Coordinate[]) {
	// Relaxed conditions: 6-18 points, many curves, no line requirement for Heart
	if (coordinates.length < 6 || coordinates.length > 18) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	const curveCount = (pathString.match(/C/g) || []).length;
	if (curveCount < 5) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	// Relaxed aspect ratio
	const minX = Math.min(...coordinates.map(c => c.x));
	const maxX = Math.max(...coordinates.map(c => c.x));
	const minY = Math.min(...coordinates.map(c => c.y));
	const maxY = Math.max(...coordinates.map(c => c.y));
	const width = maxX - minX;
	const height = maxY - minY;
	const aspectRatio = width / height;
	if (aspectRatio < 0.6 || aspectRatio > 1.5) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	// Center
	const centerX = coordinates.reduce((sum, c) => sum + c.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, c) => sum + c.y, 0) / coordinates.length;
	// Tip: point farthest from center
	const distances = coordinates.map(c => Math.hypot(c.x - centerX, c.y - centerY));
	const maxDist = Math.max(...distances);
	const avgDist = distances.reduce((a, b) => a + b, 0) / distances.length;
	const tipIndex = distances.indexOf(maxDist);
	const tip = coordinates[tipIndex];
	// The tip must be at the bottom (largest y)
	const maxYPoint = coordinates.reduce((max, c) => c.y > max.y ? c : max, coordinates[0]);
	if (Math.abs(tip.y - maxYPoint.y) > 1e-2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	// Angle at tip must be sharp
	const prev = coordinates[(tipIndex - 1 + coordinates.length) % coordinates.length];
	const next = coordinates[(tipIndex + 1) % coordinates.length];
	const v1 = { x: prev.x - tip.x, y: prev.y - tip.y };
	const v2 = { x: next.x - tip.x, y: next.y - tip.y };
	const dot = v1.x * v2.x + v1.y * v2.y;
	const mag1 = Math.hypot(v1.x, v1.y);
	const mag2 = Math.hypot(v2.x, v2.y);
	const cos = dot / (mag1 * mag2);
	const angle = Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
	if (angle > 115) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	// Check vertical symmetry: for each point, there should be a point mirrored across centerX with similar y
	let symmetryCount = 0;
	for (const c of coordinates) {
		const mirror = coordinates.find(p => Math.abs(p.x - (2 * centerX - c.x)) < width * 0.08 && Math.abs(p.y - c.y) < height * 0.08);
		if (mirror) symmetryCount++;
	}
	if (symmetryCount < coordinates.length * 0.7) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	// For 6-7 points, accept as Heart if above conditions are met (skip lobe check)
	if (coordinates.length <= 7) {
		const rotation = calculateHeartRotation(coordinates);
		return { type: 'Heart', confidence: 0.85, rotation };
	}
	// Lobe check for 8+ points
	const lobeCandidates = distances
		.map((d, i) => ({ d, i, y: coordinates[i].y, x: coordinates[i].x }))
		.filter((p, i, arr) => {
			const prev = arr[(i - 1 + arr.length) % arr.length].d;
			const next = arr[(i + 1) % arr.length].d;
			return p.d > prev && p.d > next && p.y < centerY;
		});
	const requiredLobes = coordinates.length <= 8 ? 1 : 2;
	if (lobeCandidates.length < requiredLobes) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	lobeCandidates.sort((a, b) => b.d - a.d);
	const lobe1 = lobeCandidates[0];
	const lobe2 = lobeCandidates[1];
	const lobeSymmetry = Math.abs((lobe1.x - centerX) + (lobe2.x - centerX));
	if (lobeSymmetry > width * 0.2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	if (Math.abs(lobe1.y - minY) > height * 0.4 || Math.abs(lobe2.y - minY) > height * 0.4) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	const sortedDist = [...distances].sort((a, b) => b - a);
	if (sortedDist[0] - sortedDist[1] < avgDist * 0.08) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	const rotation = calculateHeartRotation(coordinates);
	return { type: 'Heart2', confidence: 0.9, rotation };
}

/**
 * Calculate rotation of a Heart based on its orientation
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {number} - Rotation angle in degrees
 */
function calculateHeartRotation(coordinates: Coordinate[]) {
	// Calculate center
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	// Find the point farthest from center (this is the tip of the heart)
	const distances = coordinates.map((coord, index) => ({
		index,
		coord,
		distance: Math.hypot(coord.x - centerX, coord.y - centerY)
	}));
	distances.sort((a, b) => b.distance - a.distance);
	const tipPoint = distances[0].coord;
	// Calculate angle from center to tip point
	const dx = tipPoint.x - centerX;
	const dy = tipPoint.y - centerY;
	let angle = Math.atan2(dy, dx) * 180 / Math.PI;
	angle = (angle + 360) % 360;
	// Normalize: 0° is upward direction (y decreases), then subtract 180°
	let norm = (angle - 270 - 180 + 360 * 2) % 360;
	// Round to 0 if close to 360°
	if (Math.abs(norm - 360) < 1) {
		norm = 0;
	}
	return norm;
}

/**
 * Analyze if the shape is a Bang (explosion)
 * @param {string} pathString - Normalized SVG path string
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Bang detection result
 */
function analyzeBang(pathString: string, coordinates: Coordinate[]) {
	// Bang characteristics:
	// - 20-30 points (irregular, spiky shape)
	// - Many sharp angles (explosion pattern)
	// - High distance variance (irregular shape)
	// - Aspect ratio typically 1.0-1.5 (not too elongated)
	// - Mostly line commands (few curves)
	
	if (coordinates.length < 20 || coordinates.length > 30) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	const curveCount = (pathString.match(/C/g) || []).length;
	const lineCount = (pathString.match(/L/g) || []).length;
	
	// Bang should have mostly lines and few curves
	if (curveCount > lineCount * 0.5) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate bounding box and aspect ratio
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	
	// Bang should not be too elongated
	if (aspectRatio < 0.7 || aspectRatio > 1.8) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for explosion pattern (many sharp angles)
	const angles = calculateAngles(coordinates);
	const sharpAngles = angles.filter(angle => angle < 60);
	const obtuseAngles = angles.filter(angle => angle > 120);
	
	// Bang should have many sharp angles (explosion spikes)
	if (sharpAngles.length < coordinates.length * 0.4) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Bang should have few obtuse angles (not rounded)
	if (obtuseAngles.length > coordinates.length * 0.3) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for irregular shape (high variance in distances from center)
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	const distances = coordinates.map(c => Math.hypot(c.x - centerX, c.y - centerY));
	const avgDistance = distances.reduce((sum, d) => sum + d, 0) / distances.length;
	const distanceVariance = distances.reduce((sum, d) => sum + Math.pow(d - avgDistance, 2), 0) / distances.length;
	
	// Bang should have high variance (irregular, spiky shape)
	const normalizedVariance = distanceVariance / (avgDistance * avgDistance);
	if (normalizedVariance < 0.05) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Additional check: Bang should not be too circular
	if (normalizedVariance < 0.08) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for explosion-like pattern (points radiating outward)
	// Count how many points are significantly far from center
	const farPoints = distances.filter(d => d > avgDistance * 1.2).length;
	if (farPoints < coordinates.length * 0.3) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	return { type: 'Bang', confidence: 0.85, rotation: 0 };
}

/**
 * Analyze if the shape is a Paw-Print
 * @param {string} pathString - Normalized SVG path string
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Paw-Print detection result
 */
function analyzePawPrint(pathString: string, coordinates: Coordinate[]) {
	// Paw-Print characteristics:
	// - 20-35 points (multiple circles/pads)
	// - Many curve commands (organic shape)
	// - Multiple move commands (separate pads)
	// - Organic, rounded shape
	// - Aspect ratio typically 1.0-1.3 (not too elongated)
	
	if (coordinates.length < 20 || coordinates.length > 35) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	const curveCount = (pathString.match(/C/g) || []).length;
	const moveCount = (pathString.match(/M/g) || []).length;
	
	// Paw-Print should have many curves (organic shape)
	if (curveCount < 15) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Paw-Print should have multiple move commands (separate pads)
	if (moveCount < 3) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate bounding box and aspect ratio
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	
	// Paw-Print should not be too elongated
	if (aspectRatio < 0.8 || aspectRatio > 1.5) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for organic shape (mostly obtuse angles)
	const angles = calculateAngles(coordinates);
	const sharpAngles = angles.filter(angle => angle < 60);
	const obtuseAngles = angles.filter(angle => angle > 120);
	
	// Paw-Print should have few sharp angles (rounded shape)
	if (sharpAngles.length > coordinates.length * 0.2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Paw-Print should have many obtuse angles (rounded shape)
	if (obtuseAngles.length < coordinates.length * 0.3) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for organic shape (moderate variance in distances)
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	const distances = coordinates.map(c => Math.hypot(c.x - centerX, c.y - centerY));
	const avgDistance = distances.reduce((sum, d) => sum + d, 0) / distances.length;
	const distanceVariance = distances.reduce((sum, d) => sum + Math.pow(d - avgDistance, 2), 0) / distances.length;
	
	// Paw-Print should have moderate variance (organic, not too regular)
	const normalizedVariance = distanceVariance / (avgDistance * avgDistance);
	if (normalizedVariance < 0.05 || normalizedVariance > 0.25) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Additional check: Paw-Print should not be too geometric
	// Check if the shape has some irregularity (not perfect circles/squares)
	const regularAngles = angles.filter(angle => Math.abs(angle - 90) < 10 || Math.abs(angle - 60) < 10 || Math.abs(angle - 120) < 10);
	if (regularAngles.length > coordinates.length * 0.7) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	return { type: 'Paw-Print', confidence: 0.85, rotation: 0 };
}

/**
 * Analyze if the shape is a Gem (diamond-like hexagon)
 * @param {Array} coordinates - Array of 6 coordinate objects
 * @returns {object} - Gem detection result
 */
function analyzeGem(coordinates: Coordinate[]) {
	if (coordinates.length !== 6) return { type: 'unknown', confidence: 0, rotation: 0 };
	
	// Calculate sides and angles
	const sides = calculateSides(coordinates);
	const angles = calculateAngles(coordinates);
	
	// Check if it's a valid hexagon (sum of angles ≈ 720°)
	const angleSum = angles.reduce((sum, angle) => sum + angle, 0);
	if (Math.abs(angleSum - 720) > 30) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate bounding box and aspect ratio
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	
	// Gem should be taller than wide (diamond orientation)
	if (aspectRatio > 0.8) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Gem should have diamond-like pattern (alternating long and short sides)
	// Check if there are 2 pairs of equal sides
	const sortedSides = [...sides].sort((a, b) => a - b);
	const side1 = sortedSides[0];
	const side2 = sortedSides[1];
	const side3 = sortedSides[2];
	const side4 = sortedSides[3];
	const side5 = sortedSides[4];
	const side6 = sortedSides[5];
	
	// Should have 2 pairs of equal sides (diamond pattern)
	const pair1Equal = Math.abs(side1 - side2) / side1 < 0.1;
	const pair2Equal = Math.abs(side3 - side4) / side3 < 0.1;
	const pair3Equal = Math.abs(side5 - side6) / side5 < 0.1;
	
	// Should have exactly 2 pairs of equal sides (or 3 pairs for perfect gem)
	const equalPairs = [pair1Equal, pair2Equal, pair3Equal].filter(Boolean).length;
	if (equalPairs < 2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for diamond-like angles (mostly obtuse, few sharp)
	const sharpAngles = angles.filter(angle => angle < 60);
	const obtuseAngles = angles.filter(angle => angle > 120);
	
	// Gem should have few sharp angles and mostly obtuse angles
	if (sharpAngles.length > 2 || obtuseAngles.length < 4) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Additional check: Gem should have a diamond-like center point
	// The center should be roughly in the middle of the shape
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	const distances = coordinates.map(c => Math.hypot(c.x - centerX, c.y - centerY));
	const avgDistance = distances.reduce((sum, d) => sum + d, 0) / distances.length;
	const distanceVariance = distances.reduce((sum, d) => sum + Math.pow(d - avgDistance, 2), 0) / distances.length;
	
	// Gem should have moderate variance (not too circular, not too irregular)
	const normalizedVariance = distanceVariance / (avgDistance * avgDistance);
	if (normalizedVariance < 0.005 || normalizedVariance > 0.2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	return { type: 'Gem', confidence: 0.85, rotation: 0 };
}

/**
 * Analyze if the shape is a Diamond-Cards (playing card diamond)
 * @param {Array} coordinates - Array of 4 coordinate objects
 * @returns {object} - Diamond-Cards detection result
 */
function analyzeDiamondCards(coordinates: Coordinate[]) {
	if (coordinates.length !== 4) return { type: 'unknown', confidence: 0, rotation: 0 };
	
	// Calculate sides and angles
	const sides = calculateSides(coordinates);
	const angles = calculateAngles(coordinates);
	
	// Check if it's a valid quadrilateral (sum of angles ≈ 360°)
	const angleSum = angles.reduce((sum, angle) => sum + angle, 0);
	if (Math.abs(angleSum - 360) > 20) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check if all sides are equal (rhombus)
	const avgSide = sides.reduce((sum, side) => sum + side, 0) / sides.length;
	const allSidesEqual = sides.every(side => Math.abs(side - avgSide) / avgSide < 0.1);
	
	if (!allSidesEqual) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for diamond pattern: 2 sharp angles (60°) and 2 obtuse angles (120°)
	const sharpAngles = angles.filter(angle => Math.abs(angle - 60) < 10);
	const obtuseAngles = angles.filter(angle => Math.abs(angle - 120) < 10);
	
	if (sharpAngles.length !== 2 || obtuseAngles.length !== 2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate bounding box and aspect ratio
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	
	// Diamond-Cards should be taller than wide (diamond orientation)
	if (aspectRatio > 0.8) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Additional check: Diamond-Cards should not be a square (all angles 90°)
	const rightAngles = angles.filter(angle => Math.abs(angle - 90) < 5);
	if (rightAngles.length === 4) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	return { type: 'Diamond-Cards', confidence: 0.9, rotation: 0 };
}

/**
 * Analyze if the shape is a Diamond-Gem (diamond-like pentagon)
 * @param {Array} coordinates - Array of 5 coordinate objects
 * @returns {object} - Diamond-Gem detection result
 */
function analyzeDiamondGem(coordinates: Coordinate[]) {
	if (coordinates.length !== 5) return { type: 'unknown', confidence: 0, rotation: 0 };
	
	// Calculate sides and angles
	const sides = calculateSides(coordinates);
	const angles = calculateAngles(coordinates);
	
	// Check if it's a valid pentagon (sum of angles ≈ 540°)
	const angleSum = angles.reduce((sum, angle) => sum + angle, 0);
	if (Math.abs(angleSum - 540) > 30) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate bounding box and aspect ratio
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	
	// Diamond-Gem should be clearly wider than tall
	if (aspectRatio < 1.1) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Find the top and bottom points
	const sortedByY = [...coordinates].sort((a, b) => a.y - b.y);
	const topPoint = sortedByY[0];
	const bottomPoint = sortedByY[4];
	const topIndex = coordinates.findIndex(c => Math.abs(c.x - topPoint.x) < 0.1 && Math.abs(c.y - topPoint.y) < 0.1);
	const bottomIndex = coordinates.findIndex(c => Math.abs(c.x - bottomPoint.x) < 0.1 && Math.abs(c.y - bottomPoint.y) < 0.1);
	const topAngle = angles[topIndex];
	const bottomAngle = angles[bottomIndex];
	// At least one of top or bottom should be sharp (diamond-like)
	if (topAngle > 130 && bottomAngle > 130) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}

	// The 2 shortest sides must be on opposite sides, not adjacent
	const sideIdx = sides.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
	const shortIdx1 = sideIdx[0][1];
	const shortIdx2 = sideIdx[1][1];
	const diff = Math.abs(shortIdx1 - shortIdx2);
	if (diff === 1 || diff === 4) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}

	// At least one of top or bottom should be aligned with center (diamond-like)
	const centerX = coordinates.reduce((sum, c) => sum + c.x, 0) / coordinates.length;
	const topAligned = Math.abs(topPoint.x - centerX) <= boundingBox.width * 0.3;
	const bottomAligned = Math.abs(bottomPoint.x - centerX) <= boundingBox.width * 0.3;
	if (!topAligned && !bottomAligned) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}

	return { type: 'Diamond-Gem', confidence: 0.85, rotation: 0 };
}

/**
 * Analyze if the shape is a Tag (complex shape with pointed top)
 * @param {Array} coordinates - Array of 12 coordinate objects
 * @returns {object} - Tag detection result
 */
function analyzeTag(coordinates: Coordinate[]) {
	if (coordinates.length !== 12) return { type: 'unknown', confidence: 0, rotation: 0 };
	
	// Calculate angles
	const angles = calculateAngles(coordinates);
	
	// Check if it's a valid polygon (sum of angles ≈ 1800° for 12 points)
	const angleSum = angles.reduce((sum, angle) => sum + angle, 0);
	if (Math.abs(angleSum - 1800) > 50) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate bounding box and aspect ratio
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	
	// Tag should be taller than wide
	if (aspectRatio > 0.8) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Tag should have a pointed top (sharp angle at top)
	const sortedByY = [...coordinates].sort((a, b) => a.y - b.y);
	const topPoint = sortedByY[0];
	const topIndex = coordinates.findIndex(c => Math.abs(c.x - topPoint.x) < 0.1 && Math.abs(c.y - topPoint.y) < 0.1);
	const topAngle = angles[topIndex];
	
	// Top should have a relatively small angle (pointed)
	if (topAngle > 135) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Tag should have mostly obtuse angles (complex shape)
	const obtuseAngles = angles.filter(angle => angle > 120);
	if (obtuseAngles.length < coordinates.length * 0.6) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Tag should have some right angles (rectangular body)
	const rightAngles = angles.filter(angle => Math.abs(angle - 90) < 15);
	if (rightAngles.length < 1) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Additional check: Tag should have a complex pattern (not too regular)
	// Calculate center and check distance variance
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	const distances = coordinates.map(c => Math.hypot(c.x - centerX, c.y - centerY));
	const avgDistance = distances.reduce((sum, d) => sum + d, 0) / distances.length;
	const distanceVariance = distances.reduce((sum, d) => sum + Math.pow(d - avgDistance, 2), 0) / distances.length;
	
	// Tag should have significant variance (complex shape)
	const normalizedVariance = distanceVariance / (avgDistance * avgDistance);
	if (normalizedVariance < 0.05) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	return { type: 'Tag', confidence: 0.85, rotation: 0 };
}

/**
 * Analyze if the shape is a Cloud
 * @param {string} pathString - Normalized SVG path string
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Cloud detection result
 */
function analyzeCloud(pathString: string, coordinates: Coordinate[]) {
	// Cloud characteristics:
	// - Many curve commands (typically 10+)
	// - No or very few line commands
	// - 10-20 points
	// - Irregular, organic shape
	// - Aspect ratio typically 1.2-2.0 (wider than tall)
	
	const curveCount = (pathString.match(/C/g) || []).length;
	const lineCount = (pathString.match(/L/g) || []).length;
	
	// Cloud should have many curves and few/no lines
	if (curveCount < 10 || lineCount > 2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Cloud should have 10-20 points
	if (coordinates.length < 10 || coordinates.length > 20) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate bounding box and aspect ratio
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	
	// Cloud is typically wider than tall (aspect ratio > 1.2)
	if (aspectRatio < 1.2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Cloud should have irregular shape (not too circular)
	// Calculate center and check distance variance
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	const distances = coordinates.map(c => Math.hypot(c.x - centerX, c.y - centerY));
	const avgDistance = distances.reduce((sum, d) => sum + d, 0) / distances.length;
	const distanceVariance = distances.reduce((sum, d) => sum + Math.pow(d - avgDistance, 2), 0) / distances.length;
	
	// Cloud should have significant variance in distances (irregular shape)
	// If variance is too low, it's too circular
	const normalizedVariance = distanceVariance / (avgDistance * avgDistance);
	if (normalizedVariance < 0.03) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Cloud should not be too elongated (aspect ratio < 3.0)
	if (aspectRatio > 3.0) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Additional check: Cloud should have some "bumps" (local maxima/minima)
	// Count how many points are significantly above/below the average Y
	const avgY = coordinates.reduce((sum, c) => sum + c.y, 0) / coordinates.length;
	const yVariance = coordinates.reduce((sum, c) => sum + Math.pow(c.y - avgY, 2), 0) / coordinates.length;
	const yStdDev = Math.sqrt(yVariance);
	
	// Count points that are significantly above or below average Y
	const significantPoints = coordinates.filter(c => Math.abs(c.y - avgY) > yStdDev * 0.5).length;
	
	// Cloud should have some variation in Y coordinates
	if (significantPoints < coordinates.length * 0.3) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	return { type: 'Cloud', confidence: 0.85, rotation: 0 };
}

/**
 * Analyze polygon shapes
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Shape detection result
 */
function analyzePolygonShape(coordinates: Coordinate[], pathString: string) {
	if (pathString && pathString.includes('A')) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	const numPoints = coordinates.length;
	// Speech bubble: 6-8 points (check before all other shapes)
	if (numPoints >= 6 && numPoints <= 8) {
		const speechBubbleResult = analyzeSpeechBubble(coordinates);
		if (speechBubbleResult.type === 'SpeechBubble' || speechBubbleResult.type === 'SquareSpeechBubble' || speechBubbleResult.type === 'RoundSpeechBubble') {
			return speechBubbleResult;
		}
	}
	// Triangle: 3 points
	if (numPoints === 3) {
		return analyzeTriangle(coordinates);
	}
	// Quadrilateral: 4 points
	if (numPoints === 4) {
		return analyzeQuadrilateral(coordinates);
	}
	// Pentagon: 5 points
	if (numPoints === 5) {
		// Check for Diamond-Gem first (diamond-like pentagon)
		const diamondGemResult = analyzeDiamondGem(coordinates);
		if (diamondGemResult.type === 'Diamond-Gem') {
			return diamondGemResult;
		}
		
		const sides = calculateSides(coordinates);
		const angles = calculateAngles(coordinates);
		const avgSide = sides.reduce((sum, side) => sum + side, 0) / sides.length;
		const avgAngle = angles.reduce((sum, angle) => sum + angle, 0) / sides.length;
		const sidesEqual = sides.every(side => Math.abs(side - avgSide) / avgSide < 0.08);
		const anglesEqual = angles.every(angle => Math.abs(angle - avgAngle) < 8);
		const confidence = (sidesEqual && anglesEqual) ? 0.95 : 0.8;
		return { type: 'Pentagon', confidence, rotation: calculatePolygonRotation(coordinates) };
	}
	// Hexagon: 6 points
	if (numPoints === 6) {
		// Check for Gem first (diamond-like hexagon)
		const gemResult = analyzeGem(coordinates);
		if (gemResult.type === 'Gem') {
			return gemResult;
		}
		
		return analyzeHexagon(coordinates);
	}
	// Octagon: 8 points
	if (numPoints === 8) {
		const starResult = analyzeStar(coordinates);
		if (starResult.type === '4-PointedStar') {
			return starResult;
		}
		const sides = calculateSides(coordinates);
		const angles = calculateAngles(coordinates);
		const avgSide = sides.reduce((sum, side) => sum + side, 0) / sides.length;
		const avgAngle = angles.reduce((sum, angle) => sum + angle, 0) / sides.length;
		const sidesEqual = sides.every(side => Math.abs(side - avgSide) / avgSide < 0.08);
		const anglesEqual = angles.every(angle => Math.abs(angle - avgAngle) < 8);
		if (sidesEqual && anglesEqual) {
			const confidence = 0.95;
			const rotation = calculateOctagonRotation(coordinates);
			return { type: 'Octagon', confidence, rotation };
		}
		// else: do not return, continue to check for speech bubble and others
	}
	// Six-Point-Star: 12 points (check BEFORE Cross)
	if (numPoints === 12) {
		// Check for Tag first (complex shape with pointed top)
		const tagResult = analyzeTag(coordinates);
		if (tagResult.type === 'Tag') {
			return tagResult;
		}
		
		const sixStarResult = analyzeSixPointedStar(coordinates);
		if (sixStarResult.type === 'Six-Point-Star') {
			return sixStarResult;
		}
		// Cross: 12 points
		const crossResult = analyzeCross(coordinates);
		if (crossResult.type === 'Cross2') {
			return crossResult;
		}
	}
	// 5-Pointed Star: 10 points
	if (numPoints === 10) {
		const fiveStarResult = analyzeFivePointedStar(coordinates);
		if (fiveStarResult.type === 'Star' || fiveStarResult.type === 'Five-Point-Star') {
			return fiveStarResult;
		}
		// Double-headed arrow: 10 points (ArrowHorizontal) - check AFTER 5-Pointed Star
		const doubleArrowResult = analyzeDoubleHeadedArrow(coordinates);
		if (doubleArrowResult.type === 'ArrowHorizontal') {
			return doubleArrowResult;
		}
	}
	// Arrow: 7-12 points (check AFTER ArrowHorizontal to avoid false positives)
	if (numPoints >= 6 && numPoints <= 12) {
		const arrowResult = analyzeArrow(coordinates);
		if (arrowResult.type === 'Arrow') {
			return arrowResult;
		}
	}
	// Bang detection: 20-30 points (check BEFORE Letter)
	if (numPoints >= 20 && numPoints <= 30) {
		const bangResult = analyzeBang(pathString, coordinates);
		if (bangResult.type === 'Bang') {
			return bangResult;
		}
	}
	
	// Letter detection: 6-12 points (check AFTER Arrow to avoid false positives)
	if (numPoints >= 6 && numPoints <= 12) {
		const letterResult = analyzeLetter(coordinates);
		if (letterResult.type === 'Letter') {
			return letterResult;
		}
	}
	return { type: 'unknown', confidence: 0, rotation: 0 };
}

/**
 * Analyze triangle and determine orientation
 * @param {Array} coordinates - Array of 3 coordinate objects
 * @returns {object} - Triangle detection result
 */
function analyzeTriangle(coordinates: Coordinate[]) {
	if (coordinates.length !== 3) return { type: 'unknown', confidence: 0, rotation: 0 };
	
	// Calculate angles
	const angles = calculateAngles(coordinates);
	
	// Check if it's a valid triangle (sum of angles ≈ 180°)
	const angleSum = angles.reduce((sum, angle) => sum + angle, 0);
	if (Math.abs(angleSum - 180) > 10) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate rotation based on the orientation of the triangle
	const rotation = calculateTriangleRotation(coordinates);
	
	return { type: 'Triangle', confidence: 0.9, rotation: rotation };
}

/**
 * Analyze quadrilateral (Square, Diamond, Rectangle)
 * @param {Array} coordinates - Array of 4 coordinate objects
 * @returns {object} - Quadrilateral detection result
 */
function analyzeQuadrilateral(coordinates: Coordinate[]) {
	if (coordinates.length !== 4) return { type: 'unknown', confidence: 0, rotation: 0 };
	
	// Calculate sides and angles
	const sides = calculateSides(coordinates);
	const angles = calculateAngles(coordinates);
	
	// Check if it's a valid quadrilateral (sum of angles ≈ 360°)
	const angleSum = angles.reduce((sum, angle) => sum + angle, 0);
	if (Math.abs(angleSum - 360) > 20) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}

	// Check for line-like rectangle (very thin)
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	if (aspectRatio > 20 || boundingBox.height < 2) {
		return { type: 'Line', confidence: 0.97, rotation: 0 };
	}
	if (aspectRatio < 0.05 || boundingBox.width < 2) {
		return { type: 'Line', confidence: 0.97, rotation: 90 };
	}

	// Check for Diamond-Cards (4 points, equal sides, 60°/120° angles) BEFORE parallelogram
	const diamondCardsResult = analyzeDiamondCards(coordinates);
	if (diamondCardsResult.type === 'Diamond-Cards') {
		return diamondCardsResult;
	}
	
	// Check if it's a parallelogram (opposite sides equal, opposite angles equal, but not all angles 90°)
	const parallelogramResult = checkParallelogram(sides, angles, coordinates);
	if (parallelogramResult) {
		return parallelogramResult;
	}

	// Check if it's a trapezoid (one pair of sides nearly parallel)
	const isTrapezoid = checkTrapezoid(coordinates);
	if (isTrapezoid) {
		const rotation = calculateTrapezoidRotation(coordinates);
		return { type: 'Trapezoid', confidence: 0.85, rotation };
	}

	// Check if all sides are equal
	const avgSide = sides.reduce((sum, side) => sum + side, 0) / sides.length;
	const allSidesEqual = sides.every(side => Math.abs(side - avgSide) / avgSide < 0.1);

	// Check if all angles are 90°
	const allAngles90 = angles.every(angle => Math.abs(angle - 90) < 5);

	if (allSidesEqual && allAngles90) {
		// Both sides and angles are equal - it's a Square (including rotated squares/diamonds)
		const rotation = calculatePolygonRotation(coordinates);
		return { type: 'Square', confidence: 0.9, rotation: rotation };
	}

	// Check if it's a rectangle (opposite sides equal, all angles 90°)
	const isRectangle = checkRectangle(sides, angles);
	if (isRectangle) {
		const rotation = calculatePolygonRotation(coordinates);
		return { type: 'Rectangle', confidence: 0.85, rotation: rotation };
	}

	// Check if it's a diamond (all sides equal, but not all angles 90°)
	const isDiamond = checkDiamond(sides, angles);
	if (isDiamond) {
		const rotation = calculatePolygonRotation(coordinates);
		return { type: 'Square', confidence: 0.85, rotation: rotation };
	}
	

	
	return { type: 'Quadrilateral', confidence: 0.7, rotation: calculatePolygonRotation(coordinates) };
}

/**
 * Analyze hexagon and determine orientation
 * @param {Array} coordinates - Array of 6 coordinate objects
 * @returns {object} - Hexagon detection result
 */
function analyzeHexagon(coordinates: Coordinate[]) {
	if (coordinates.length !== 6) return { type: 'unknown', confidence: 0, rotation: 0 };
	
	// Calculate sides and angles
	const sides = calculateSides(coordinates);
	const angles = calculateAngles(coordinates);
	
	// Check if it's a valid hexagon (sum of angles ≈ 720°)
	const angleSum = angles.reduce((sum, angle) => sum + angle, 0);
	if (Math.abs(angleSum - 720) > 30) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check if it's a regular hexagon (all sides and angles are approximately equal)
	const avgSide = sides.reduce((sum, side) => sum + side, 0) / sides.length;
	const avgAngle = angles.reduce((sum, angle) => sum + angle, 0) / sides.length;
	
	const sidesEqual = sides.every(side => Math.abs(side - avgSide) / avgSide < 0.15);
	const anglesEqual = angles.every(angle => Math.abs(angle - avgAngle) < 15);
	
	// Hexagon should have relatively equal sides and angles
	if (!sidesEqual || !anglesEqual) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for ArrowBlock-like characteristics (significantly wider than tall)
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	
	// If aspect ratio is too high (> 1.5), it might be an ArrowBlock, not a hexagon
	if (aspectRatio > 1.5) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Determine orientation based on aspect ratio
	let type = 'Hexagon';
	let rotation = 0;
	
	if (aspectRatio > 1.08) {
		type = 'Hexagon';
		rotation = 0; // Horizontal hexagon is at 0°
	} else if (aspectRatio < 0.92) {
		type = 'Hexagon';
		rotation = 90; // Vertical hexagon is at 90°
	} else {
		// For regular hexagons, use the generic rotation calculation
		rotation = calculatePolygonRotation(coordinates);
	}
	
	return { type: type, confidence: 0.85, rotation: rotation };
}

/**
 * Calculate sides of a polygon
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {Array} - Array of side lengths
 */
function calculateSides(coordinates: Coordinate[]) {
	const sides = [];
	for (let i = 0; i < coordinates.length; i++) {
		const next = (i + 1) % coordinates.length;
		const dx = coordinates[next].x - coordinates[i].x;
		const dy = coordinates[next].y - coordinates[i].y;
		sides.push(Math.sqrt(dx * dx + dy * dy));
	}
	return sides;
}

/**
 * Calculate angles of a polygon
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {Array} - Array of angles in degrees
 */
export function calculateAngles(coordinates: Coordinate[]) {
	const angles = [];
	for (let i = 0; i < coordinates.length; i++) {
		const prev = (i - 1 + coordinates.length) % coordinates.length;
		const curr = i;
		const next = (i + 1) % coordinates.length;
		
		const v1 = {
			x: coordinates[prev].x - coordinates[curr].x,
			y: coordinates[prev].y - coordinates[curr].y
		};
		const v2 = {
			x: coordinates[next].x - coordinates[curr].x,
			y: coordinates[next].y - coordinates[curr].y
		};
		
		const dot = v1.x * v2.x + v1.y * v2.y;
		const det = v1.x * v2.y - v1.y * v2.x;
		const angle = Math.atan2(det, dot) * 180 / Math.PI;
		angles.push(Math.abs(angle));
	}
	return angles;
}

/**
 * Check if quadrilateral is a diamond
 * @param {Array} sides - Array of side lengths
 * @param {Array} angles - Array of angles
 * @returns {boolean} - True if diamond
 */
function checkDiamond(sides: number[], angles: number[]) {
	const tolerance = 0.1;
	
	// All sides should be equal
	const avgSide = sides.reduce((sum, side) => sum + side, 0) / sides.length;
	const sidesEqual = sides.every(side => Math.abs(side - avgSide) / avgSide < tolerance);
	
	// Opposite angles should be equal
	const anglesEqual = Math.abs(angles[0] - angles[2]) < 5 && Math.abs(angles[1] - angles[3]) < 5;
	
	return sidesEqual && anglesEqual;
}

/**
 * Check if quadrilateral is a rectangle
 * @param {Array} sides - Array of side lengths
 * @param {Array} angles - Array of angles
 * @returns {boolean} - True if rectangle
 */
function checkRectangle(sides: number[], angles: number[]) {
	const tolerance = 0.1;
	
	// Opposite sides should be equal
	const sidesEqual = Math.abs(sides[0] - sides[2]) / sides[0] < tolerance && Math.abs(sides[1] - sides[3]) / sides[1] < tolerance;
	
	// All angles should be 90°
	const anglesEqual = angles.every(angle => Math.abs(angle - 90) < 5);
	
	return sidesEqual && anglesEqual;
}

/**
 * Check if quadrilateral is a parallelogram and return detection result
 * @param {Array} sides - Array of side lengths
 * @param {Array} angles - Array of angles
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object|null} - Parallelogram detection result or null if not parallelogram
 */
function checkParallelogram(sides: number[], angles: number[], coordinates: Coordinate[]) {
	const tolerance = 0.1;
	
	// Opposite sides should be equal
	const oppositeSidesEqual = Math.abs(sides[0] - sides[2]) / sides[0] < tolerance && Math.abs(sides[1] - sides[3]) / sides[1] < tolerance;
	
	// Opposite angles should be equal
	const oppositeAnglesEqual = Math.abs(angles[0] - angles[2]) < 5 &&
								Math.abs(angles[1] - angles[3]) < 5;
	
	// Not all angles should be 90° (that would be a rectangle/square)
	const notAllAngles90 = !angles.every(angle => Math.abs(angle - 90) < 5);
	
	if (oppositeSidesEqual && oppositeAnglesEqual && notAllAngles90) {
		const rotation = calculateParallelogramRotation(coordinates);
		const parallelogramType = determineParallelogramType(coordinates);
		return { type: parallelogramType, confidence: 0.85, rotation: rotation };
	}
	
	return null;
}

/**
 * Calculate bounding box of coordinates
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Bounding box {minX, maxX, minY, maxY, width, height}
 */
export function calculateBoundingBox(coordinates: Coordinate[]) {
	const minX = Math.min(...coordinates.map(c => c.x));
	const maxX = Math.max(...coordinates.map(c => c.x));
	const minY = Math.min(...coordinates.map(c => c.y));
	const maxY = Math.max(...coordinates.map(c => c.y));
	
	return {
		minX, maxX, minY, maxY,
		width: maxX - minX,
		height: maxY - minY
	};
}

/**
 * Calculate rotation of a polygon based on its orientation
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {number} - Rotation angle in degrees
 */
function calculatePolygonRotation(coordinates: Coordinate[]) {
	// Calculate sides
	const sides = calculateSides(coordinates);
	
	// Check if all sides are approximately equal (like in a square/diamond)
	const avgSide = sides.reduce((sum, side) => sum + side, 0) / sides.length;
	const allSidesEqual = sides.every(side => Math.abs(side - avgSide) / avgSide < 0.1);
	
	// For pentagons, use the orientation of the main vertex
	if (coordinates.length === 5) {
		return calculatePentagonRotation(coordinates);
	}
	
	let sideIndex = 0;
	
	if (allSidesEqual) {
		// For shapes with equal sides (square, diamond), use the first side
		sideIndex = 0;
	} else {
		// For other shapes, use the longest side
		sideIndex = sides.indexOf(Math.max(...sides));
	}
	
	const start = coordinates[sideIndex];
	const end = coordinates[(sideIndex + 1) % coordinates.length];
	
	// Calculate angle of the side
	const dx = end.x - start.x;
	const dy = end.y - start.y;
	const angle = Math.atan2(dy, dx) * 180 / Math.PI;
	
	// Normalize to 0-360 degrees
	return (angle + 360) % 360;
}

/**
 * Calculate rotation of a pentagon based on its main vertex orientation
 * @param {Array} coordinates - Array of 5 coordinate objects
 * @returns {number} - Rotation angle in degrees
 */
function calculatePentagonRotation(coordinates: Coordinate[]) {
	// Find the main vertex (highest or lowest point)
	const sortedByY = [...coordinates].sort((a, b) => a.y - b.y);
	const topVertex = sortedByY[0];
	const bottomVertex = sortedByY[4];
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	// Determine if the pentagon points up or down
	const topDistance = Math.abs(topVertex.y - centerY);
	const bottomDistance = Math.abs(bottomVertex.y - centerY);
	
	const isPointingUp = topDistance > bottomDistance;
	
	// For pentagons pointing up, normalize to 0°
	// For pentagons pointing down, normalize to 180°
	if (isPointingUp) {
		// If pointing up, return 0° (regardless of actual angle)
		return 0;
	} else {
		// If pointing down, return 180°
		return 180;
	}
}

/**
 * Calculate rotation of a triangle based on its orientation
 * @param {Array} coordinates - Array of 3 coordinate objects
 * @returns {number} - Rotation angle in degrees (0 for up, 180 for down)
 */
function calculateTriangleRotation(coordinates: Coordinate[]) {
	// Find the base of the triangle (longest side)
	const sides = calculateSides(coordinates);
	const maxSideIndex = sides.indexOf(Math.max(...sides));

	const baseStart = coordinates[maxSideIndex];
	const baseEnd = coordinates[(maxSideIndex + 1) % 3];
	const apex = coordinates[(maxSideIndex + 2) % 3];

	// Calculate the midpoint of the base
	const midY = (baseStart.y + baseEnd.y) / 2;

	// If the apex is above the base (y smaller), pointing up (0°)
	if (apex.y < midY - 1e-3) return 0;
	// If the apex is below the base (y larger), pointing down (180°)
	if (apex.y > midY + 1e-3) return 180;

	// If unclear, return the actual angle of the base
	const dx = baseEnd.x - baseStart.x;
	const dy = baseEnd.y - baseStart.y;
	const baseAngle = Math.atan2(dy, dx) * 180 / Math.PI;
	return (baseAngle + 360) % 360;
}

// Calculate octagon rotation: find the side closest to parallel to X-axis (angle close to 0 or 180)
function calculateOctagonRotation(coordinates: Coordinate[]) {
	const sides = [];
	for (let i = 0; i < coordinates.length; i++) {
		const next = (i + 1) % coordinates.length;
		const dx = coordinates[next].x - coordinates[i].x;
		const dy = coordinates[next].y - coordinates[i].y;
		const angle = Math.atan2(dy, dx) * 180 / Math.PI;
		sides.push({ angle, idx: i });
	}
	// Find the side with angle closest to 0 or 180
	let minDiff = 999, bestAngle = 0;
	for (const s of sides) {
		const diff0 = Math.abs(s.angle);
		const diff180 = Math.abs(Math.abs(s.angle) - 180);
		if (diff0 < minDiff) { minDiff = diff0; bestAngle = s.angle; }
		if (diff180 < minDiff) { minDiff = diff180; bestAngle = (s.angle > 0 ? 180 : -180); }
	}
	// Normalize to 0-360
	const norm = (bestAngle + 360) % 360;
	if (Math.abs(norm - 180) < 5) return 0;
	return norm;
}

/**
 * Analyze if the shape is a 4-pointed star
 * @param {Array} coordinates - Array of 8 coordinate objects
 * @returns {object} - Star detection result
 */
function analyzeStar(coordinates: Coordinate[]) {
	if (coordinates.length !== 8) return { type: 'unknown', confidence: 0, rotation: 0 };
	
	const angles = calculateAngles(coordinates);
	const angleSum = angles.reduce((sum, angle) => sum + angle, 0);
	
	// 4-pointed star has sum of angles > 720° due to concave angles
	if (angleSum < 750) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for star pattern: alternating sharp (~50°) and obtuse (~140°) angles
	const sharpAngles = angles.filter(angle => Math.abs(angle - 50) < 10);
	const obtuseAngles = angles.filter(angle => Math.abs(angle - 140) < 10);
	
	// Should have 4 sharp angles and 4 obtuse angles
	if (sharpAngles.length === 4 && obtuseAngles.length === 4) {
		const rotation = calculateStarRotation(coordinates);
		return { type: '4-PointedStar', confidence: 0.9, rotation: rotation };
	}
	
	return { type: 'unknown', confidence: 0, rotation: 0 };
}

/**
 * Calculate rotation of a 4-pointed star
 * @param {Array} coordinates - Array of 8 coordinate objects
 * @returns {number} - Rotation angle in degrees
 */
function calculateStarRotation(coordinates: Coordinate[]) {
	// Find the top point (highest Y coordinate)
	const topPoint = coordinates.reduce((top, coord) => 
		coord.y < top.y ? coord : top
	);
	
	// Calculate center
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	// Calculate angle from center to top point
	const dx = topPoint.x - centerX;
	const dy = topPoint.y - centerY;
	let angle = Math.atan2(dy, dx) * 180 / Math.PI;
	// Normalize to 0-360 degrees
	angle = (angle + 360) % 360;
	// If pointing up (close to 270°), return 0°
	if (Math.abs(angle - 270) < 5) return 0;
	// If pointing down (close to 90°), return 180°
	if (Math.abs(angle - 90) < 5) return 180;
	// Otherwise, redefine the coordinate system with Y up as 0°
	return (angle + 90) % 360;
}

/**
 * Analyze if the shape is a 5-pointed star
 * @param {Array} coordinates - Array of 10 coordinate objects
 * @returns {object} - Star detection result
 */
function analyzeFivePointedStar(coordinates: Coordinate[]) {
	if (coordinates.length !== 10) return { type: 'unknown', confidence: 0, rotation: 0 };
	const angles = calculateAngles(coordinates);
	const angleSum = angles.reduce((sum, angle) => sum + angle, 0);
	// 5-pointed star SVG: total angles can vary significantly due to concave angles
	// Allow a wider range for angle sum
	if (angleSum < 700 || angleSum > 900) return { type: 'unknown', confidence: 0, rotation: 0 };
	// Pattern: 5 sharp angles ~36° (allow wider range), 5 obtuse angles ~108°
	const sharpAngles = angles.filter(angle => Math.abs(angle - 36) < 25);
	const obtuseAngles = angles.filter(angle => Math.abs(angle - 108) < 25);
	if (sharpAngles.length === 5 && obtuseAngles.length === 5) {
			// Distinguish between thin/thick Star based on sharp angle
	const rotation = calculateFiveStarRotation(coordinates);
	// Thin Star: sharp angle ~36°, Thick Star: sharp angle ~52°
	const avgSharpAngle = sharpAngles.reduce((sum, angle) => sum + angle, 0) / sharpAngles.length;
	if (avgSharpAngle > 45) {
		return { type: 'Five-Point-Star', confidence: 0.9, rotation };
	} else {
		return { type: 'Star', confidence: 0.9, rotation };
	}
	}
	return { type: 'unknown', confidence: 0, rotation: 0 };
}

/**
 * Analyze if the shape is a 6-pointed star
 * @param {Array} coordinates - Array of 12 coordinate objects
 * @returns {object} - Six-Point-Star detection result
 */
function analyzeSixPointedStar(coordinates: Coordinate[]) {
	if (coordinates.length !== 12) return { type: 'unknown', confidence: 0, rotation: 0 };
	
	const angles = calculateAngles(coordinates);
	const angleSum = angles.reduce((sum, angle) => sum + angle, 0);
	
	// 6-pointed star has sum of angles > 720° due to concave angles
	if (angleSum < 720) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for star pattern: alternating sharp (~60°) and obtuse (~120°) angles
	const sharpAngles = angles.filter(angle => Math.abs(angle - 60) < 15);
	const obtuseAngles = angles.filter(angle => Math.abs(angle - 120) < 15);
	
	// Should have 6 sharp angles and 6 obtuse angles
	if (sharpAngles.length === 6 && obtuseAngles.length === 6) {
		const rotation = calculateSixStarRotation(coordinates);
		return { type: 'Six-Point-Star', confidence: 0.9, rotation: rotation };
	}
	
	return { type: 'unknown', confidence: 0, rotation: 0 };
}

/**
 * Calculate rotation of a 6-pointed star
 * @param {Array} coordinates - Array of 12 coordinate objects
 * @returns {number} - Rotation angle in degrees
 */
function calculateSixStarRotation(coordinates: Coordinate[]) {
	// Find the top point (highest Y coordinate)
	const topPoint = coordinates.reduce((top, coord) => 
		coord.y < top.y ? coord : top
	);
	
	// Calculate center
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	// Calculate angle from center to top point
	const dx = topPoint.x - centerX;
	const dy = topPoint.y - centerY;
	let angle = Math.atan2(dy, dx) * 180 / Math.PI;
	// Normalize to 0-360 degrees
	angle = (angle + 360) % 360;
	// If pointing up (close to 270°), return 0°
	if (Math.abs(angle - 270) < 5) return 0;
	// If pointing down (close to 90°), return 180°
	if (Math.abs(angle - 90) < 5) return 180;
	// Otherwise, redefine the coordinate system with Y up as 0°
	return (angle + 90) % 360;
}

function calculateFiveStarRotation(coordinates: Coordinate[]) {
	// Find the top vertex (smallest y)
	const topPoint = coordinates.reduce((top, coord) => coord.y < top.y ? coord : top);
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	let angle = Math.atan2(topPoint.y - centerY, topPoint.x - centerX) * 180 / Math.PI;
	angle = (angle + 360) % 360;
	if (Math.abs(angle - 270) < 5) return 0;
	if (Math.abs(angle - 90) < 5) return 180;
	return (angle + 90) % 360;
}

/**
 * Analyze if the shape is an arrow
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Arrow detection result
 */
function analyzeArrow(coordinates: Coordinate[]) {
	const numPoints = coordinates.length;
	if (numPoints < 6 || numPoints > 12) return { type: 'unknown', confidence: 0, rotation: 0 };
	
	// Arrow has characteristics: has a sharp point (arrow tip) and body
	// Find the sharpest point (smallest angle)
	const angles = calculateAngles(coordinates);
	const minAngle = Math.min(...angles);
	
	// If there's a sharp angle (< 60°), it could be an arrow
	if (minAngle < 60) {
		const rotation = calculateArrowRotation(coordinates);
		return { type: 'Arrow', confidence: 0.85, rotation: rotation };
	}
	
	return { type: 'unknown', confidence: 0, rotation: 0 };
}

/**
 * Calculate rotation of an arrow based on its direction
 * @param {Array} coordinates - Array of coordinate objects
 * @param {number} tipIndex - Index of the arrow tip
 * @returns {number} - Rotation angle in degrees
 */
function calculateArrowRotation(coordinates: Coordinate[]) {
	const xs = coordinates.map(c => c.x);
	const ys = coordinates.map(c => c.y);
	const width = Math.max(...xs) - Math.min(...xs);
	const height = Math.max(...ys) - Math.min(...ys);

	let tip: Coordinate;
	const centerX = xs.reduce((a, b) => a + b, 0) / xs.length;
	const centerY = ys.reduce((a, b) => a + b, 0) / ys.length;

	if (Math.abs(width - height) / Math.max(width, height) < 0.12) {
		// If width ~ height, choose tip as the point farthest from center
		tip = coordinates.reduce((farthest, c) => {
			const d = Math.hypot(c.x - centerX, c.y - centerY);
			const dF = Math.hypot(farthest.x - centerX, farthest.y - centerY);
			return d > dF ? c : farthest;
		});
	} else if (width > height) {
		// Horizontal arrow
		const maxX = Math.max(...xs);
		const minX = Math.min(...xs);
		const rightTip = coordinates.find(c => Math.abs(c.x - maxX) < 1e-2);
		const leftTip = coordinates.find(c => Math.abs(c.x - minX) < 1e-2);
		if (Math.abs(maxX - centerX) > Math.abs(minX - centerX)) {
			tip = rightTip as Coordinate;
		} else {
			tip = leftTip as Coordinate;
		}
	} else {
		// Vertical arrow
		const maxY = Math.max(...ys);
		const minY = Math.min(...ys);
		const upTip = coordinates.find(c => Math.abs(c.y - minY) < 1e-2);
		const downTip = coordinates.find(c => Math.abs(c.y - maxY) < 1e-2);
		if (Math.abs(maxY - centerY) > Math.abs(minY - centerY)) {
			tip = downTip as Coordinate;
		} else {
			tip = upTip as Coordinate;
		}
	}

	// Calculate angle from center to tip
	const dx = tip.x - centerX;
	const dy = tip.y - centerY;
	let angle = Math.atan2(dy, dx) * 180 / Math.PI;
	angle = (angle + 360) % 360;

	// For arrows that are approximately square-like, check if they're close to cardinal directions
	if (Math.abs(width - height) / Math.max(width, height) < 0.12) {
		// Check if the angle is very close to cardinal directions (0°, 90°, 180°, 270°)
		const tolerance = 2; // 2 degree tolerance
		
		if (Math.abs(angle - 0) < tolerance || Math.abs(angle - 360) < tolerance) {
			return 0;
		}
		if (Math.abs(angle - 90) < tolerance) {
			return 90;
		}
		if (Math.abs(angle - 180) < tolerance) {
			return 180;
		}
		if (Math.abs(angle - 270) < tolerance) {
			return 270;
		}
		
		// If not close to cardinal directions, return the actual angle
		return angle;
	}
	
	// For clearly directional arrows, use simplified logic
	// ArrowRight (pointing right): 0°
	if (width >= height && Math.abs(tip.x - Math.max(...xs)) < 1e-2) return 0;
	// ArrowLeft (pointing left): 180°
	if (width >= height && Math.abs(tip.x - Math.min(...xs)) < 1e-2) return 180;
	// ArrowUp (pointing up): 270°
	if (height > width && Math.abs(tip.y - Math.min(...ys)) < 1e-2) return 270;
	// ArrowDown (pointing down): 90°
	if (height > width && Math.abs(tip.y - Math.max(...ys)) < 1e-2) return 90;

	return angle;
}

/**
 * Test function to validate shape detection
 * @param {string} shapeName - Name of the shape to test
 * @param {string} pathString - SVG path string
 */
export function testShapeDetection(shapeName: string, pathString: string) {
	const result = detectBasicShape(pathString);
	console.log(`Testing ${shapeName}:`);
	console.log(`  Expected: ${shapeName}`);
	console.log(`  Detected: ${result.type}`);
	console.log(`  Confidence: ${result.confidence}`);
	console.log(`  Rotation: ${result.rotation.toFixed(1)}°`);
	console.log(`  Match: ${result.type === shapeName ? '✓' : '✗'}`);
	console.log('');
	return result;
}

/**
 * Calculate rotation of a parallelogram based on its orientation
 * @param {Array} coordinates - Array of 4 coordinate objects
 * @returns {number} - Rotation angle in degrees
 */
function calculateParallelogramRotation(coordinates: Coordinate[]) {
	if (coordinates.length !== 4) return 0;
	
	// Find the top and bottom points
	const sortedByY = [...coordinates].sort((a, b) => a.y - b.y);
	const topPoints = sortedByY.slice(0, 2);
	const bottomPoints = sortedByY.slice(2);
	
	// Calculate the average X of top and bottom points
	const topAvgX = topPoints.reduce((sum, p) => sum + p.x, 0) / topPoints.length;
	const bottomAvgX = bottomPoints.reduce((sum, p) => sum + p.x, 0) / bottomPoints.length;
	
	// If top is to the right of bottom, it's pointing right (0°)
	// If top is to the left of bottom, it's pointing left (180°)
	if (topAvgX > bottomAvgX) {
		return 0; // ParallelogramRight
	} else {
		return 180; // ParallelogramLeft
	}
}

/**
 * Determine if parallelogram is Right or Left based on tilt direction
 * @param {Array} coordinates - Array of 4 coordinate objects
 * @returns {string} - 'ParallelogramRight' or 'ParallelogramLeft'
 */
function determineParallelogramType(coordinates: Coordinate[]) {
	if (coordinates.length !== 4) return 'Parallelogram';
	
	// Calculate the tilt direction by comparing the top and bottom edges
	// For a parallelogram, the top edge should be offset from the bottom edge
	
	// Find the top and bottom edges by comparing Y coordinates
	const sortedByY = [...coordinates].sort((a, b) => a.y - b.y);
	const topPoints = sortedByY.slice(0, 2); // Two points with lowest Y
	const bottomPoints = sortedByY.slice(2);  // Two points with highest Y
	
	// Calculate the average X position of top and bottom edges
	const topAvgX = (topPoints[0].x + topPoints[1].x) / 2;
	const bottomAvgX = (bottomPoints[0].x + bottomPoints[1].x) / 2;
	
	// Calculate the offset direction
	const offset = topAvgX - bottomAvgX;
	
	// If top edge is to the right of bottom edge (positive offset), it's ParallelogramRight
	// If top edge is to the left of bottom edge (negative offset), it's ParallelogramLeft
	if (offset > 0) {
		return 'ParallelogramRight';
	} else {
		return 'ParallelogramLeft';
	}
}

/**
 * Check if the shape is a trapezoid
 * @param {Array} coordinates - Array of 4 coordinate objects
 * @returns {boolean} - True if the shape is a trapezoid
 */
function checkTrapezoid(coordinates: Coordinate[]) {
	if (coordinates.length !== 4) return false;
	// Calculate vectors for each side
	const v = [];
	for (let i = 0; i < 4; i++) {
		const next = (i + 1) % 4;
		v.push({
			x: coordinates[next].x - coordinates[i].x,
			y: coordinates[next].y - coordinates[i].y
		});
	}
	// Calculate angle between two pairs of opposite sides
	function angleBetween(v1: { x: number, y: number }, v2: { x: number, y: number }) {
		const dot = v1.x * v2.x + v1.y * v2.y;
		const mag1 = Math.hypot(v1.x, v1.y);
		const mag2 = Math.hypot(v2.x, v2.y);
		const cos = dot / (mag1 * mag2);
		return Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
	}
	const angle0_2 = angleBetween(v[0], v[2]);
	const angle1_3 = angleBetween(v[1], v[3]);
	// If there's 1 pair of opposite sides nearly parallel (angle close to 0 or 180 degrees)
	const tolerance = 12; // degrees
	const pair0 = (Math.abs(angle0_2) < tolerance || Math.abs(angle0_2 - 180) < tolerance);
	const pair1 = (Math.abs(angle1_3) < tolerance || Math.abs(angle1_3 - 180) < tolerance);
	return (pair0 !== pair1) || (pair0 && !pair1) || (!pair0 && pair1); // only 1 pair nearly parallel
}

/**
 * Calculate rotation of a trapezoid
 * @param {Array} coordinates - Array of 4 coordinate objects
 * @returns {number} - Rotation angle in degrees
 */
function calculateTrapezoidRotation(coordinates: Coordinate[]) {
	if (coordinates.length !== 4) return 0;
	// Find two parallel sides (angle close to 0 or 180 degrees)
	const v = [];
	for (let i = 0; i < 4; i++) {
		const next = (i + 1) % 4;
		v.push({
			x: coordinates[next].x - coordinates[i].x,
			y: coordinates[next].y - coordinates[i].y
		});
	}
	function angleBetween(v1: { x: number, y: number }, v2: { x: number, y: number }) {
		const dot = v1.x * v2.x + v1.y * v2.y;
		const mag1 = Math.hypot(v1.x, v1.y);
		const mag2 = Math.hypot(v2.x, v2.y);
		const cos = dot / (mag1 * mag2);
		return Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
	}
	const angle0_2 = angleBetween(v[0], v[2]);
	const tolerance = 12;
	let topIdx, bottomIdx;
	if (Math.abs(angle0_2) < tolerance || Math.abs(angle0_2 - 180) < tolerance) {
		topIdx = 0; bottomIdx = 2;
	} else {
		topIdx = 1; bottomIdx = 3;
	}
	// Compare average y of two parallel sides
	const topY = (coordinates[topIdx].y + coordinates[(topIdx + 1) % 4].y) / 2;
	const bottomY = (coordinates[bottomIdx].y + coordinates[(bottomIdx + 1) % 4].y) / 2;
	const topLen = Math.hypot(
		coordinates[(topIdx + 1) % 4].x - coordinates[topIdx].x,
		coordinates[(topIdx + 1) % 4].y - coordinates[topIdx].y
	);
	const bottomLen = Math.hypot(
		coordinates[(bottomIdx + 1) % 4].x - coordinates[bottomIdx].x,
		coordinates[(bottomIdx + 1) % 4].y - coordinates[bottomIdx].y
	);
	if (topY < bottomY && topLen < bottomLen) {
		return 0; // TrapezoidUp
	} else if (topY > bottomY && topLen < bottomLen) {
		return 180; // TrapezoidDown
	} else if (topY < bottomY && topLen > bottomLen) {
		return 180; // TrapezoidDown (smaller base on top)
	} else {
		return 0; // TrapezoidUp (smaller base on bottom)
	}
}

/**
 * Analyze if the shape is a double-headed arrow (ArrowHorizontal)
 * @param {Array} coordinates - Array of 10 coordinate objects
 * @returns {object} - ArrowHorizontal detection result
 */
function analyzeDoubleHeadedArrow(coordinates: Coordinate[]) {
	if (coordinates.length !== 10) return { type: 'unknown', confidence: 0, rotation: 0 };
	// Find 2 sharpest points (smallest angles)
	const angles = calculateAngles(coordinates);
	const sorted = angles
		.map((angle, idx) => ({ angle, idx }))
		.sort((a, b) => a.angle - b.angle);
	const tip1Idx = sorted[0].idx;
	const tip2Idx = sorted[1].idx;
	const tip1 = coordinates[tip1Idx];
	const tip2 = coordinates[tip2Idx];
	// Check symmetry through center
	const centerX = coordinates.reduce((sum, c) => sum + c.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, c) => sum + c.y, 0) / coordinates.length;
	const d1 = Math.hypot(tip1.x - centerX, tip1.y - centerY);
	const d2 = Math.hypot(tip2.x - centerX, tip2.y - centerY);
	if (Math.abs(d1 - d2) / Math.max(d1, d2) > 0.15) return { type: 'unknown', confidence: 0, rotation: 0 };
	// Vector connecting 2 tips
	const dx = tip2.x - tip1.x;
	const dy = tip2.y - tip1.y;
	let angle = Math.atan2(dy, dx) * 180 / Math.PI;
	angle = (angle + 360) % 360;
	// If vector connecting 2 tips is nearly parallel to X-axis (horizontal), then it's ArrowHorizontal
	const isHorizontal = (Math.abs(angle) < 20 || Math.abs(angle - 180) < 20);
	if (!isHorizontal) return { type: 'unknown', confidence: 0, rotation: 0 };
	// Determine direction: right tip larger than left tip → 0°, otherwise 180°
	const rotation = tip1.x < tip2.x ? 0 : 180;
	return { type: 'ArrowHorizontal', confidence: 0.9, rotation };
}

/**
 * Analyze if the shape is a cross
 * @param {Array} coordinates - Array of 12 coordinate objects
 * @returns {object} - Cross detection result
 */
function analyzeCross(coordinates: Coordinate[]) {
	if (coordinates.length !== 12) return { type: 'unknown', confidence: 0, rotation: 0 };

	// Calculate angles
	const angles = calculateAngles(coordinates);
	// All angles should be close to 90°
	const allRightAngles = angles.every(angle => Math.abs(angle - 90) < 10);
	if (!allRightAngles) return { type: 'unknown', confidence: 0, rotation: 0 };

	// Check for 3 pairs of parallel sides (cross arms)
	// Calculate vectors for each side
	const vectors = [];
	for (let i = 0; i < 12; i++) {
		const next = (i + 1) % 12;
		vectors.push({
			dx: coordinates[next].x - coordinates[i].x,
			dy: coordinates[next].y - coordinates[i].y
		});
	}
	// Count how many sides are nearly horizontal or vertical
	let horizontal = 0, vertical = 0;
	for (const v of vectors) {
		const angle = Math.atan2(v.dy, v.dx) * 180 / Math.PI;
		const norm = (angle + 360) % 360;
		if (Math.abs(norm) < 10 || Math.abs(norm - 180) < 10) horizontal++;
		else if (Math.abs(norm - 90) < 10 || Math.abs(norm - 270) < 10) vertical++;
	}
	// Cross should have at least 4 horizontal and 4 vertical sides
	if (horizontal < 4 || vertical < 4) return { type: 'unknown', confidence: 0, rotation: 0 };

	return { type: 'Cross2', confidence: 0.9, rotation: 0 };
}

/**
 * Analyze if the shape is a speech bubble
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - SpeechBubble detection result
 */
function analyzeSpeechBubble(coordinates: Coordinate[]) {
	const bbox = calculateBoundingBox(coordinates);
	const width = bbox.width;
	const height = bbox.height;
	const aspectRatio = width / height;
	if (aspectRatio < 0.7 || aspectRatio > 2.5) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	const angles = calculateAngles(coordinates);
	const sharpAngles = angles.filter(a => a < 80);
	const rightAngles = angles.filter(a => Math.abs(a - 90) < 12);
	const obtuseAngles = angles.filter(a => a > 120);
	// Check for square speech bubble (mostly right angles)
	if (sharpAngles.length === 1 && rightAngles.length >= 4 && obtuseAngles.length <= 2) {
		const minAngleIndex = angles.indexOf(Math.min(...angles));
		const tailPoint = coordinates[minAngleIndex];
		const bodyPoints = coordinates.filter((_, idx) => idx !== minAngleIndex);
		const centerY = bodyPoints.reduce((sum, p) => sum + p.y, 0) / bodyPoints.length;
		const tailDirection = tailPoint.y > centerY;
		const rotation = tailDirection ? 0 : 180;
		const isSquareBubble = aspectRatio >= 0.9 && aspectRatio <= 1.1;
		return {
			type: isSquareBubble ? 'SquareSpeechBubble' : 'SpeechBubble',
			confidence: 0.9,
			rotation
		};
	}
	// Check for round speech bubble (mostly obtuse angles, one sharp angle)
	if (sharpAngles.length === 1 && obtuseAngles.length >= 4 && rightAngles.length <= 3) {
		const minAngleIndex = angles.indexOf(Math.min(...angles));
		const tailPoint = coordinates[minAngleIndex];
		const bodyPoints = coordinates.filter((_, idx) => idx !== minAngleIndex);
		const centerY = bodyPoints.reduce((sum, p) => sum + p.y, 0) / bodyPoints.length;
		const tailDirection = tailPoint.y > centerY;
		const rotation = tailDirection ? 0 : 180;
		return {
			type: 'RoundSpeechBubble',
			confidence: 0.9,
			rotation
		};
	}
	return { type: 'unknown', confidence: 0, rotation: 0 };
}

export { analyzeSpeechBubble };

/**
 * Analyze if the shape is a Quatrefoil (4-lobed flower shape)
 * @param {string} pathString - Normalized SVG path string
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Quatrefoil detection result
 */
function analyzeQuatrefoil(pathString: string, coordinates: Coordinate[]) {
	const curveCount = (pathString.match(/C/g) || []).length;
	const lineCount = (pathString.match(/L/g) || []).length;
	
	// Quatrefoil should have many curve commands and few/no line commands
	if (curveCount < 50 || lineCount > 5) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Quatrefoil should have many coordinates (complex shape)
	if (coordinates.length < 40 || coordinates.length > 100) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate bounding box and aspect ratio
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	
	// Quatrefoil should be roughly square (aspect ratio close to 1)
	if (aspectRatio < 0.8 || aspectRatio > 1.2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate center and check distance variance
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	const distances = coordinates.map(c => Math.hypot(c.x - centerX, c.y - centerY));
	const avgDistance = distances.reduce((sum, d) => sum + d, 0) / distances.length;
	const distanceVariance = distances.reduce((sum, d) => sum + Math.pow(d - avgDistance, 2), 0) / distances.length;
	
	// Quatrefoil should have moderate variance (not too circular, not too irregular)
	const normalizedVariance = distanceVariance / (avgDistance * avgDistance);
	if (normalizedVariance < 0.005 || normalizedVariance > 0.2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for 4-fold symmetry (4 lobes)
	// Find the 4 points farthest from center (potential lobes)
	const sortedByDistance = distances.map((d, i) => ({ d, i })).sort((a, b) => b.d - a.d);
	const top4Points = sortedByDistance.slice(0, 4);
	const lobePoints = top4Points.map(p => coordinates[p.i]);
	
	// Calculate distances between lobe points to check for 4-fold symmetry
	const lobeDistances = [];
	for (let i = 0; i < lobePoints.length; i++) {
		for (let j = i + 1; j < lobePoints.length; j++) {
			const dist = Math.hypot(lobePoints[i].x - lobePoints[j].x, lobePoints[i].y - lobePoints[j].y);
			lobeDistances.push(dist);
		}
	}
	
	// Check if the lobe points form a roughly square pattern
	const avgLobeDistance = lobeDistances.reduce((sum, d) => sum + d, 0) / lobeDistances.length;
	const lobeDistanceVariance = lobeDistances.reduce((sum, d) => sum + Math.pow(d - avgLobeDistance, 2), 0) / lobeDistances.length;
	const normalizedLobeVariance = lobeDistanceVariance / (avgLobeDistance * avgLobeDistance);
	
	// Quatrefoil should have 4-fold symmetry (low variance in lobe distances)
	if (normalizedLobeVariance > 0.4) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check if the path is closed (contains Z command)
	if (!pathString.includes('Z')) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	return { type: 'Quatrefoil', confidence: 0.85, rotation: 0 };
}

/**
 * Analyze if the shape is a Circle
 * @param {string} pathString - Normalized SVG path string
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Circle detection result
 */
function analyzeCircle(pathString: string, coordinates: Coordinate[]) {
	const curveCount = (pathString.match(/C/g) || []).length;
	const lineCount = (pathString.match(/L/g) || []).length;
	
	// Circle should have mostly curves and few lines
	if (curveCount <= lineCount * 2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Circle should have reasonable number of coordinates (not too many like text)
	// Allow more coordinates for circles since they can be very smooth
	if (coordinates.length > 100) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate bounding box and aspect ratio
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	
	// Circle should be approximately round (aspect ratio close to 1)
	if (aspectRatio < 0.8 || aspectRatio > 1.2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate center and check if all points are approximately equidistant
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	const distances = coordinates.map(c => Math.hypot(c.x - centerX, c.y - centerY));
	const avgDistance = distances.reduce((sum, d) => sum + d, 0) / distances.length;
	const distanceVariance = distances.reduce((sum, d) => sum + Math.pow(d - avgDistance, 2), 0) / distances.length;
	
	// Circle should have low variance in distances from center
	const normalizedVariance = distanceVariance / (avgDistance * avgDistance);
	if (normalizedVariance > 0.1) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check if the path is closed (contains Z command)
	if (!pathString.includes('Z')) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	return { type: 'Circle', confidence: 0.9, rotation: 0 };
}

/**
 * Analyze if the shape is a Crescent (Moon)
 * @param {string} pathString - Normalized SVG path string
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Crescent detection result
 */
function analyzeCrescent(pathString: string, coordinates: Coordinate[]) {
	if (coordinates.length < 10 || coordinates.length > 20) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	const curveCount = (pathString.match(/C/g) || []).length;
	const lineCount = (pathString.match(/L/g) || []).length;
	
	// Crescent should have many curves and few lines
	if (curveCount < 8 || lineCount > 4) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate bounding box and aspect ratio
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	
	// Crescent is typically wider than tall (aspect ratio > 1.2)
	if (aspectRatio < 1.2 || aspectRatio > 2.5) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Find the two tips (points farthest from center)
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	const distances = coordinates.map((coord, index) => ({
		index,
		coord,
		distance: Math.hypot(coord.x - centerX, coord.y - centerY)
	}));
	
	// Sort by distance to find the two farthest points
	distances.sort((a, b) => b.distance - a.distance);
	
	// Check if we have two prominent tips
	const tip1 = distances[0];
	const tip2 = distances[1];
	const avgDistance = distances.reduce((sum, d) => sum + d.distance, 0) / distances.length;
	
	// Both tips should be significantly farther from center than average
	if (tip1.distance < avgDistance * 1.3 || tip2.distance < avgDistance * 1.2) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check if tips are at opposite ends (far apart from each other)
	const tipDistance = Math.hypot(tip1.coord.x - tip2.coord.x, tip1.coord.y - tip2.coord.y);
	const maxPossibleDistance = Math.hypot(boundingBox.width, boundingBox.height);
	
	// Tips should be far apart (at least 70% of the maximum possible distance)
	if (tipDistance < maxPossibleDistance * 0.7) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check if both tips have sharp angles
	const angles = calculateAngles(coordinates);
	const tip1Angle = angles[tip1.index];
	const tip2Angle = angles[tip2.index];
	
	// Both tips should have sharp angles (< 60 degrees)
	if (tip1Angle > 60 || tip2Angle > 60) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for concave inner curve (crescent should have a "bite" taken out)
	// Find the point closest to center (should be in the concave area)
	const closestPoint = distances[distances.length - 1];
	const closestDistance = closestPoint.distance;
	
	// The closest point should be significantly closer to center than average
	if (closestDistance > avgDistance * 0.7) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check symmetry - the shape should be roughly symmetrical
	const leftmost = coordinates.reduce((left, c) => c.x < left.x ? c : left, coordinates[0]);
	const rightmost = coordinates.reduce((right, c) => c.x > right.x ? c : right, coordinates[0]);
	const leftDist = Math.abs(leftmost.x - centerX);
	const rightDist = Math.abs(rightmost.x - centerX);
	const symmetryRatio = Math.abs(leftDist - rightDist) / Math.max(leftDist, rightDist);
	
	// Should be reasonably symmetrical
	if (symmetryRatio > 0.3) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Additional check: Crescent should not be too circular
	const distanceVariance = distances.reduce((sum, d) => sum + Math.pow(d.distance - avgDistance, 2), 0) / distances.length;
	const normalizedVariance = distanceVariance / (avgDistance * avgDistance);
	
	// Should have significant variance (not circular)
	if (normalizedVariance < 0.15) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// If all conditions are met, it's a Crescent
	const rotation = calculateCrescentRotation(coordinates);
	return { type: 'Crescent', confidence: 0.8, rotation: rotation };
}

/**
 * Calculate rotation of a Crescent based on its orientation
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {number} - Rotation angle in degrees
 */
function calculateCrescentRotation(coordinates: Coordinate[]) {
	// Find the center
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	// Find the two tips (farthest points from center)
	const distances = coordinates.map((coord, index) => ({
		index,
		coord,
		distance: Math.hypot(coord.x - centerX, coord.y - centerY)
	}));
	distances.sort((a, b) => b.distance - a.distance);
	
	const tip1 = distances[0].coord;
	const tip2 = distances[1].coord;
	
	// Calculate the vector from tip1 to tip2
	const dx = tip2.x - tip1.x;
	const dy = tip2.y - tip1.y;
	let angle = Math.atan2(dy, dx) * 180 / Math.PI;
	angle = (angle + 360) % 360;
	
	// Normalize: 0° is horizontal (crescent pointing right)
	// 90° is vertical (crescent pointing up)
	// 180° is horizontal (crescent pointing left)
	// 270° is vertical (crescent pointing down)
	
	// Round to nearest 90 degrees for cardinal directions
	const normalizedAngle = Math.round(angle / 90) * 90;
	return normalizedAngle % 360;
}

/**
 * Analyze if the shape is a letter (like K, V, W, etc.)
 * @param {Array} coordinates - Array of coordinate objects
 * @returns {object} - Letter detection result
 */
function analyzeLetter(coordinates: Coordinate[]) {
	const numPoints = coordinates.length;
	
	// Letters typically have 5-12 points
	if (numPoints < 5 || numPoints > 12) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Calculate angles
	const angles = calculateAngles(coordinates);
	const sharpAngles = angles.filter(angle => angle < 60);
	const rightAngles = angles.filter(angle => Math.abs(angle - 90) < 15);
	const obtuseAngles = angles.filter(angle => angle > 120);
	
	// Calculate bounding box and aspect ratio
	const boundingBox = calculateBoundingBox(coordinates);
	const aspectRatio = boundingBox.width / boundingBox.height;
	
	// Letters are typically taller than wide (aspect ratio < 1.5)
	if (aspectRatio > 1.5) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for letter-like characteristics:
	// 1. Should have some vertical lines (for letters like K, V, W, etc.)
	// 2. Should have some horizontal lines
	// 3. Should have irregular shape (not geometric)
	
	// Calculate vectors for each side
	const vectors = [];
	for (let i = 0; i < coordinates.length; i++) {
		const next = (i + 1) % coordinates.length;
		vectors.push({
			dx: coordinates[next].x - coordinates[i].x,
			dy: coordinates[next].y - coordinates[i].y
		});
	}
	
	// Count vertical and horizontal lines
	let verticalLines = 0, horizontalLines = 0;
	for (const v of vectors) {
		const angle = Math.atan2(v.dy, v.dx) * 180 / Math.PI;
		const norm = (angle + 360) % 360;
		if (Math.abs(norm - 90) < 15 || Math.abs(norm - 270) < 15) {
			verticalLines++;
		} else if (Math.abs(norm) < 15 || Math.abs(norm - 180) < 15) {
			horizontalLines++;
		}
	}
	
	// Letters should have both vertical and horizontal lines
	if (verticalLines < 1 || horizontalLines < 1) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Check for irregular shape (not too geometric)
	// Calculate center and check distance variance
	const centerX = coordinates.reduce((sum, coord) => sum + coord.x, 0) / coordinates.length;
	const centerY = coordinates.reduce((sum, coord) => sum + coord.y, 0) / coordinates.length;
	
	const distances = coordinates.map(c => Math.hypot(c.x - centerX, c.y - centerY));
	const avgDistance = distances.reduce((sum, d) => sum + d, 0) / distances.length;
	const distanceVariance = distances.reduce((sum, d) => sum + Math.pow(d - avgDistance, 2), 0) / distances.length;
	
	// Letters should have significant variance in distances (irregular shape)
	const normalizedVariance = distanceVariance / (avgDistance * avgDistance);
	if (normalizedVariance < 0.03) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	// Additional checks for specific letter patterns:
	
	// Check for V-like pattern (2 sharp angles, mostly vertical lines)
	if (sharpAngles.length >= 2 && verticalLines >= 2 && horizontalLines <= 2) {
		return { type: 'Letter', confidence: 0.8, rotation: 0 };
	}
	
	// Check for W-like pattern (multiple sharp angles, zigzag pattern)
	if (sharpAngles.length >= 3 && verticalLines >= 2) {
		return { type: 'Letter', confidence: 0.8, rotation: 0 };
	}
	
	// Check for A-like pattern (1 sharp angle at top, mostly right angles)
	if (sharpAngles.length === 1 && rightAngles.length >= 4) {
		return { type: 'Letter', confidence: 0.8, rotation: 0 };
	}
	
	// Check for T-like pattern (mostly right angles, horizontal top bar)
	if (rightAngles.length >= 6 && horizontalLines >= 2) {
		return { type: 'Letter', confidence: 0.8, rotation: 0 };
	}
	
	// Check for L-like pattern (mostly right angles, vertical and horizontal)
	if (rightAngles.length >= 4 && verticalLines >= 1 && horizontalLines >= 1) {
		return { type: 'Letter', confidence: 0.8, rotation: 0 };
	}
	
	// Check for I-like pattern (mostly right angles, multiple horizontal bars)
	if (rightAngles.length >= 8 && horizontalLines >= 3) {
		return { type: 'Letter', confidence: 0.8, rotation: 0 };
	}
	
	// Check for K-like pattern (mix of angles, asymmetric)
	if (sharpAngles.length >= 1 && rightAngles.length >= 2 && obtuseAngles.length >= 1) {
		return { type: 'Letter', confidence: 0.8, rotation: 0 };
	}
	
	// General letter pattern: mix of different angle types
	if (sharpAngles.length >= 1 && rightAngles.length >= 2) {
		return { type: 'Letter', confidence: 0.7, rotation: 0 };
	}
	
	// Additional check: Letters should not be too symmetric (unlike arrows)
	// Check if the shape has asymmetric characteristics
	const leftmost = coordinates.reduce((left, c) => c.x < left.x ? c : left, coordinates[0]);
	const rightmost = coordinates.reduce((right, c) => c.x > right.x ? c : right, coordinates[0]);
	const leftDist = Math.abs(leftmost.x - centerX);
	const rightDist = Math.abs(rightmost.x - centerX);
	const symmetryRatio = Math.abs(leftDist - rightDist) / Math.max(leftDist, rightDist);
	
	// Letters are typically asymmetric, but some (like I) can be symmetric
	// So we'll be more lenient here
	if (symmetryRatio < 0.05 && rightAngles.length < 6) {
		return { type: 'unknown', confidence: 0, rotation: 0 };
	}
	
	return { type: 'Letter', confidence: 0.6, rotation: 0 };
}