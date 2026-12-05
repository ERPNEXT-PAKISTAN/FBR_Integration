import frappe

from fbr_integration.print_format_sync import sync_print_formats


def execute():
	sync_print_formats()
