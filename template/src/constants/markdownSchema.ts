import type { Config } from "dompurify";

/**
 * HTML allowlist for rendered markdown: a port of hast-util-sanitize's default
 * (GitHub-style) schema, previously applied through rehype-sanitize.
 * `class` is not allowed: no style depends on it.
 */
export const MARKDOWN_SCHEMA: Config = {
	ALLOWED_TAGS:
		"a b blockquote br code dd del details div dl dt em h1 h2 h3 h4 h5 h6 hr i img input ins kbd li ol p picture pre q rp rt ruby s samp section source span strike strong sub summary sup table tbody td tfoot th thead tr tt ul var".split(
			" ",
		),
	ALLOWED_ATTR: [
		// Allowed on any tag in the source schema.
		..."abbr accept accept-charset accesskey action align alt axis border cellpadding cellspacing char charoff charset checked clear colspan color cols compact coords datetime dir enctype frame hspace headers height hreflang for id ismap itemprop label lang maxlength media method multiple name nohref noshade nowrap open prompt readonly rev rowspan rows rules scope selected shape size span start summary tabindex title usemap valign value width".split(
			" ",
		),
		// Tag-specific in the source schema; DOMPurify cannot scope per tag.
		"href",
		"cite",
		"longdesc",
		"src",
		"srcset",
		"itemscope",
		"itemtype",
		"aria-describedby",
		"aria-label",
		"aria-labelledby",
		"data-footnote-ref",
		"data-footnote-backref",
		"data-footnotes",
	],
	ALLOW_DATA_ATTR: false,
	ALLOW_ARIA_ATTR: false,
};
