/**
 * @file Makefile grammar for tree-sitter
 * @license MIT
 * @see {@link https://www.gnu.org/software/make/manual/make.html|GNU Make Manual}
 */

module.exports = grammar({
    name: 'makefile',

    extras: $ => [
        $.comment,
        /[ \t\f\v]/,
        alias(token(seq('\\', /[\r\n]+/)), '\\'),
    ],

    conflicts: $ => [
        [$._instruction, $.variable_assignment],
        [$._instruction, $._rule],
        [$.variable_assignment, $._rule],
        [$.word, $.text],
        [$.text],
        [$.word],
        [$.variable_name, $.text],
        [$.variable_name, $._word],
        [$.targets, $.word],
        [$._cond_args, $.string],
        [$._arguments, $.text],
        [$.variable_name],
        [$._word],
        [$.targets],
        [$.prerequisites, $.word],
        [$.prerequisites, $._word],
        [$._recipe_line],
        [$._rule_body],
        [$._directive, $.variable_assignment],
        [$.export_directive, $.variable_assignment],
        [$.unexport_directive, $.variable_assignment],
        [$.override_directive, $.variable_assignment],
        [$.private_directive, $.variable_assignment],
        [$._variable_modifier, $.export_directive],
        [$._variable_modifier, $.unexport_directive],
        [$.variable_assignment, $.define_directive_top],
    ],

    rules: {
        makefile: $ => repeat(choice(
            $._instruction,
            $._nl
        )),

        _instruction: $ => choice(
            $.variable_assignment,
            $._rule,
            $._directive,
            $.conditional,
        ),

        // 6.5 Setting Variables
        variable_assignment: $ => seq(
            optional(seq(field('targets', $.targets), ':')),
            repeat(field('modifier', $._variable_modifier)),
            choice(
                seq(
                    field('name', $.variable_name),
                    field('operator', choice('=', ':=', '::=', '?=', '+=', '!=')),
                    optional(field('value', $.text))
                ),
                $.define_directive
            ),
            $._nl
        ),

        _variable_modifier: $ => choice('override', 'export', 'unexport', 'private'),

        variable_name: $ => repeat1($._word),
        targets: $ => repeat1($._word),

        prerequisites: $ => choice(
            seq(repeat1($._word), optional(seq('|', repeat1($._word)))),
            seq('|', repeat1($._word))
        ),

        // 4.2 Rule Syntax
        _rule: $ => choice(
            $.ordinary_rule,
            $.static_pattern_rule
        ),

        ordinary_rule: $ => seq(
            field('targets', $.targets),
            field('operator', choice(':', '::', '&:')),
            optional(field('prerequisites', $.prerequisites)),
            $._rule_body
        ),

        static_pattern_rule: $ => seq(
            field('targets', $.targets),
            ':',
            field('target_pattern', $._word),
            ':',
            optional(field('prerequisites', $.prerequisites)),
            $._rule_body
        ),

        _rule_body: $ => seq(
            choice(
                seq(';', optional($._recipe_line), $._nl),
                $._nl
            ),
            repeat($._prefixed_recipe_line)
        ),

        _prefixed_recipe_line: $ => seq(
            $._recipeprefix,
            optional($._recipe_line),
            $._nl
        ),

        _recipeprefix: $ => '\t',

        _recipe_line: $ => alias($.text, $.recipe_line),

        // Directives
        _directive: $ => choice(
            $.include_directive,
            $.vpath_directive,
            $.export_directive,
            $.unexport_directive,
            $.override_directive,
            $.undefine_directive,
            $.load_directive,
            $.define_directive_top
        ),

        include_directive: $ => seq(choice('include', '-include', 'sinclude'), repeat1($._word), $._nl),
        vpath_directive: $ => seq('vpath', optional(seq($._word, optional(repeat1($._word)))), $._nl),

        export_directive: $ => seq('export', optional(repeat1($._word)), $._nl),
        unexport_directive: $ => seq('unexport', repeat1($._word), $._nl),
        override_directive: $ => seq('override', $.undefine_directive),
        undefine_directive: $ => seq('undefine', $._word, $._nl),
        private_directive: $ => seq('private', $.variable_assignment), // Should be handled by variable_assignment but keep for safety

        load_directive: $ => seq('load', repeat1($._word), $._nl),

        define_directive_top: $ => seq(
            repeat(field('modifier', $._variable_modifier)),
            $.define_directive,
            $._nl
        ),

        define_directive: $ => seq(
            'define',
            field('name', $._word),
            optional(field('operator', choice('=', ':=', '::=', '?=', '+=', '!=', ''))),
            $._nl,
            optional(field('value', alias(repeat1($._raw_line), $.raw_text))),
            'endef'
        ),

        _raw_line: $ => seq(/[^\n]*/, $._nl),

        // 7 Conditionals
        conditional: $ => seq(
            choice($.ifeq, $.ifneq, $.ifdef, $.ifndef),
            repeat(choice($._instruction, $._prefixed_recipe_line, $._nl)),
            repeat($.elsif),
            optional($.else),
            'endif',
            $._nl
        ),

        ifeq: $ => seq('ifeq', $._cond_args, $._nl),
        ifneq: $ => seq('ifneq', $._cond_args, $._nl),
        ifdef: $ => seq('ifdef', $._word, $._nl),
        ifndef: $ => seq('ifndef', $._word, $._nl),

        _cond_args: $ => choice(
            seq('(', optional($.text), ',', optional($.text), ')'),
            seq($._word, $._word),
            seq('"', optional($.text), '"', '"', optional($.text), '"'),
            seq("'", optional($.text), "'", "'", optional($.text), "'"),
            seq('"', optional($.text), '"', ',', '"', optional($.text), '"'),
            seq("'", optional($.text), "'", ',', "'", optional($.text), "'"),
        ),

        elsif: $ => seq('else', choice($.ifeq, $.ifneq, $.ifdef, $.ifndef), repeat(choice($._instruction, $._prefixed_recipe_line, $._nl))),
        else: $ => seq('else', $._nl, repeat(choice($._instruction, $._prefixed_recipe_line, $._nl))),

        // Common
        _word: $ => choice(
            $.word,
            $.variable_reference,
            $.function_call,
            $.automatic_variable,
            $.archive
        ),

        word: $ => token(seq(
            choice(
                /[^ \t\r\n:=#\(\)\{\}\|&;'"\\]/,
                seq('\\', /./)
            ),
            repeat(choice(
                /[^ \t\r\n:=#\(\)\{\}\|&;'"\\]/,
                seq('\\', /./)
            ))
        )),

        variable_reference: $ => seq(
            choice('$', '$$'),
            choice(
                /[^\s\(\)\{\}]/,
                seq('(', $.text, ')'),
                seq('{', $.text, '}')
            )
        ),

        automatic_variable: $ => seq(
            choice('$', '$$'),
            choice(
                choice('@', '%', '<', '?', '^', '+', '/', '*'),
                seq(choice('(', '{'), choice('@', '%', '<', '?', '^', '+', '/', '*'), optional(choice('D', 'F')), choice(')', '}'))
            )
        ),

        function_call: $ => seq(
            choice('$', '$$'),
            choice(
                seq('(', field('function', $.function_name), optional($._function_arguments), ')'),
                seq('{', field('function', $.function_name), optional($._function_arguments), '}')
            )
        ),

        _function_arguments: $ => seq(
            /[ \t\f\v]+/,
            $._arguments
        ),

        function_name: $ => choice(
            'subst', 'patsubst', 'strip', 'findstring', 'filter', 'filter-out',
            'sort', 'word', 'wordlist', 'words', 'firstword', 'lastword',
            'dir', 'notdir', 'suffix', 'basename', 'addsuffix', 'addprefix',
            'join', 'wildcard', 'realpath', 'abspath', 'error', 'warning',
            'info', 'origin', 'flavor', 'foreach', 'if', 'or', 'and',
            'call', 'eval', 'file', 'value', 'shell', 'intcmp', 'let'
        ),

        _arguments: $ => choice(
            seq(optional($.text), repeat1(seq(',', optional($.text)))),
            $.text
        ),

        text: $ => repeat1(choice(
            $._word,
            $.string,
            token(prec(-1, /[^$#\n\t,;]+/))
        )),

        string: $ => choice(
            seq('"', repeat(choice(/[^"$]/, $.variable_reference, $.function_call)), '"'),
            seq("'", repeat(choice(/[^'$]/, $.variable_reference, $.function_call)), "'"),
        ),

        archive: $ => seq($.word, token.immediate('('), repeat1($.word), ')'),

        comment: $ => /#.*/,
        _nl: $ => /[\r\n]+/,
    }
});
