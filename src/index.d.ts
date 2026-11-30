export interface MatchOptions {
	rule: number[];
}

export interface FindOptions {
	rule: number[];
}

/**
 * Initializes the library.
 */
export declare function init(): Promise<void>;

/**
 * Destroys the library.
 */
export declare function destroy(): Promise<void>;

/**
 * Determines whether the given text matches a specified mora (syllable) pattern.  
 * 
 * @param text The input text to be analyzed (typically Japanese).
 * @param options The options for the match operation.
 * @returns Returns true if the text matches the specified pattern, otherwise false.
 * 
 * @example
 * await match("古池や蛙飛び込む水の音", { rule: [5, 7, 5] }) // => true
 */
export declare function match(
	text: string,
	options?: Partial<MatchOptions>
): Promise<boolean>;

/**
 * Extracts substrings from the given text that match a specified mora (syllable) pattern.  
 * 
 * @param text The input text to be analyzed (typically Japanese).
 * @param options The options for the find operation.
 * @returns Returns an array of matched substrings. If no match is found, an empty array is returned.
 * 
 * @example
 * await find("古池や蛙飛び込む水の音", { rule: [5, 7, 5] }) // => ["古池や 蛙飛び込む 水の音"]
 */
export declare function find(
	text: string,
	options?: Partial<FindOptions>
): Promise<string[]>;