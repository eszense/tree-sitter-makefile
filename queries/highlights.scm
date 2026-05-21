; Keywords
(include_directive ["include" "-include" "sinclude"] @keyword)
(vpath_directive "vpath" @keyword)
(export_directive "export" @keyword)
(unexport_directive "unexport" @keyword)
(override_directive "override" @keyword)
(undefine_directive "undefine" @keyword)
(load_directive "load" @keyword)
(define_directive ["define" "endef"] @keyword)

["ifeq" "ifneq" "ifdef" "ifndef" "else" "endif"] @keyword
["override" "export" "unexport" "private"] @keyword

; Operators
(variable_assignment operator: _ @operator)
(ordinary_rule operator: _ @operator)
(static_pattern_rule ":" @operator)
(define_directive operator: _ @operator)

; Variables
(variable_name) @variable
(variable_reference ["$" "$$"] @punctuation.special)
(automatic_variable ["$" "$$"] @punctuation.special)
(automatic_variable) @variable.builtin

; Functions
(function_name) @function.builtin
(function_call ["$" "$$"] @punctuation.special)

; Common
(comment) @comment
(string) @string
(targets) @type

(recipe_line) @string.special
